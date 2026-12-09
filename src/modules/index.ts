import { carCare } from './carCare';
import { grill } from './grill';
import { knots } from './knots';
import { manualDriving } from './manualDriving';
import { toolsDiy } from './toolsDiy';
import type { ModuleDef, Unit } from './types';

export const modules: ModuleDef[] = [
  manualDriving,
  carCare,
  toolsDiy,
  grill,
  knots,
];

export function getModule(moduleId: string): ModuleDef | undefined {
  return modules.find((m) => m.id === moduleId);
}

export function getUnit(moduleId: string, unitId: string): { module: ModuleDef; unit: Unit } | undefined {
  const module = getModule(moduleId);
  if (!module) return undefined;
  const unit = module.units.find((u) => u.id === unitId);
  if (!unit) return undefined;
  return { module, unit };
}

export type { ModuleDef, Unit } from './types';
