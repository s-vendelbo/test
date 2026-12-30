<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Skin;
use Illuminate\Support\Facades\Log;
use Throwable;
use VlyDev\Steam\InspectLink;

class Cs2FloatService
{
    /**
     * Decode a masked CS2 inspect link and save its item data.
     *
     * Classic inspect links require a Game Coordinator lookup
     * and are deliberately left unchanged.
     */
    public function updateSkin(Skin $skin): bool
    {
        if ($skin->game !== 'cs2' || empty($skin->inspect_link)) {
            return false;
        }

        if (! InspectLink::isMasked($skin->inspect_link)) {
            return false;
        }

        try {
            $item = InspectLink::deserialize($skin->inspect_link);

            if ($item->paintwear === null) {
                return false;
            }

            $skin->forceFill([
                'float_value' => $item->paintwear,
                'paint_seed' => $item->paintseed,
                'pattern_index' => $item->paintindex,
            ])->save();

            return true;
        } catch (Throwable $exception) {
            Log::warning('CS2 inspect link could not be decoded.', [
                'skin_id' => $skin->id,
                'error' => $exception->getMessage(),
            ]);

            return false;
        }
    }
}
