import { ReturnPortal } from '../scene/ReturnPortal';
import { ENV_RETURN } from '../lib/stations';
export function EnvironmentWorld() {
  return (<group><ambientLight intensity={1} /><mesh rotation-x={-Math.PI / 2}><planeGeometry args={[400, 400]} /><meshStandardMaterial color="#1d3a1b" /></mesh><ReturnPortal portal={ENV_RETURN} kind="environment" /></group>);
}
