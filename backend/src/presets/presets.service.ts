import { Injectable } from '@nestjs/common';
import { PresetDefinition, PresetId } from './preset.types';
import { vetPreset } from './vet.preset';

@Injectable()
export class PresetsService {
  private readonly presets: Record<PresetId, PresetDefinition> = {
    VET: vetPreset,
  };

  getDefaultPreset(): PresetDefinition {
    return this.presets.VET;
  }

  getPreset(id: PresetId): PresetDefinition {
    return this.presets[id];
  }
}
