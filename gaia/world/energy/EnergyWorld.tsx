import { ReturnPortal } from '../scene/ReturnPortal';
import { ENERGY_RETURN } from '../lib/stations';
export function EnergyWorld() {
  return (<group><ambientLight intensity={1} /><mesh rotation-x={-Math.PI / 2}><planeGeometry args={[400, 400]} /><meshStandardMaterial color="#333" /></mesh><ReturnPortal portal={ENERGY_RETURN} kind="energy" /></group>);
}
