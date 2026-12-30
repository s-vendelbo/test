<?php

namespace App\Http\Controllers;

use App\Jobs\SyncSteamInventory;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Database\QueryException;
use Laravel\Socialite\Facades\Socialite;
use Throwable;

class SteamAuthController extends Controller
{
    public function redirect()
    {
        return Socialite::driver('steam')->redirect();
    }

    public function callback(Request $request)
    {
        try {
            $steamUser = Socialite::driver('steam')->user();
            $steamId = (string) $steamUser->getId();

            if (!preg_match('/^7656119\d{10}$/', $steamId)) {
                return redirect()
                    ->route('login')
                    ->with('error', 'Steam returned an invalid account ID.');
            }

            // Safely link Steam to an already authenticated account.
            if ($request->user()) {
                $currentUser = $request->user();

                if ($currentUser->steam_id && $currentUser->steam_id !== $steamId) {
                    return redirect()
                        ->route('steam.index')
                        ->with('error', 'Another Steam account is already linked. Contact support if you need help switching.');
                }

                $alreadyLinked = User::where('steam_id', $steamId)
                    ->where('id', '!=', $currentUser->id)
                    ->exists();

                if ($alreadyLinked) {
                    return redirect()
                        ->route('steam.index')
                        ->with('error', 'That Steam account is already linked to another SkinVault account.');
                }

                $currentUser->forceFill([
                    'steam_id' => $steamId,
                    'steam_name' => $steamUser->getNickname() ?: $steamUser->getName(),
                    'steam_avatar' => $steamUser->getAvatar(),
                    'steam_profile_url' => 'https://steamcommunity.com/profiles/'.$steamId,
                ])->save();

                $this->queueCs2InventorySyncIfDue($currentUser);

                return redirect()
                    ->route('steam.index')
                    ->with('success', 'Steam account linked successfully.');
            }

            // Find an existing SkinVault account.
            $user = User::where('steam_id', $steamId)->first();

            // Automatically create a new account if necessary.
            if (!$user) {
                $steamName = $steamUser->getNickname()
                    ?: $steamUser->getName()
                    ?: 'Steam User';

                try {
                    $user = User::create([
                        'name' => $steamName,
                        'email' => null,
                        'password' => null,
                        'steam_id' => $steamId,
                        'steam_name' => $steamName,
                        'steam_avatar' => $steamUser->getAvatar(),
                        'steam_profile_url' => 'https://steamcommunity.com/profiles/'.$steamId,
                    ]);
                } catch (QueryException $exception) {
                    // Handle two simultaneous sign-ins for the same Steam ID.
                    $user = User::where('steam_id', $steamId)->first();

                    if (!$user) {
                        throw $exception;
                    }
                }
            }

            Auth::login($user, true);
            $request->session()->regenerate();

            $this->queueCs2InventorySyncIfDue($user);

            return redirect()->intended(route('steam.index'));

        } catch (Throwable $exception) {
            Log::warning('Steam authentication failed', [
                'message' => $exception->getMessage(),
            ]);

            return redirect()
                ->route('login')
                ->with('error', 'Steam sign-in failed. Please try again.');
        }
    }

    private function queueCs2InventorySyncIfDue(User $user): void
    {
        try {
            if (!$user->steam_id) {
                return;
            }

            if (
                $user->steam_synced_at
                && $user->steam_synced_at->gt(now()->subHours(6))
            ) {
                return;
            }

            SyncSteamInventory::dispatch(
                $user->id,
                $user->steam_id,
                'cs2'
            );

        } catch (Throwable $exception) {
            Log::warning('Could not queue automatic CS2 inventory sync', [
                'user_id' => $user->id,
                'message' => $exception->getMessage(),
            ]);
        }
    }
}