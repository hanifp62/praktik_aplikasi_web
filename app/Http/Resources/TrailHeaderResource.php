<?php

namespace App\Http\Resources;

use App\Models\Trail;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Identitas jalur di kepala halaman rinci dan halaman menunggu: nama, gunung, provinsi,
 * dan ketinggian puncak, sudah diformat di server.
 *
 * Ketinggian puncak di sini hanya keterangan identitas gunung, bukan ukuran kesulitan
 * (BR-02). Karena itu ia disusun di lapisan presentasi ini, bukan di app/Services yang
 * menjadi lapisan penilaian dan dijaga LockedBusinessRulesTest dari MDPL.
 *
 * @mixin Trail
 */
class TrailHeaderResource extends JsonResource
{
    public function __construct(Trail $trail)
    {
        parent::__construct($trail);
    }

    /**
     * @return array{id: int, slug: string, name: string, description: ?string, mountain: string, mountainId: int, mountainUrl: string, province: ?string, mdpl: ?string}
     */
    public function toArray(Request $request): array
    {
        $mdpl = $this->mountain->elevation_mdpl;

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'description' => $this->description,
            'mountain' => $this->mountain->name,
            'mountainId' => $this->mountain->id,
            // Remah ke halaman gunung (spec v3 bagian 6.4, DK-44).
            'mountainUrl' => route('mountains.show', $this->mountain),
            'province' => $this->mountain->province,
            'mdpl' => $mdpl !== null ? number_format((int) $mdpl, 0, ',', '.').' mdpl' : null,
        ];
    }
}
