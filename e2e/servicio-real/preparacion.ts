import path from 'node:path';
import { comprobarAislamiento } from './aislamiento';

export default async function preparacion() {
  await comprobarAislamiento(path.resolve(__dirname, '..', '..'));
}
