/**
 * Where the two may build. It is added to the list when the game for two is loaded, and does not stand in data/buildAreas.ts,
 * so that the one-player game knows nothing of the hill.
 */
import { BUILD_AREAS } from '../data/buildAreas';
import { CLEAR, HILL } from './HillShape';

BUILD_AREAS.push({ id: 'beacon_hill', inside: (x, z, y) => y > -1.5 && x > HILL.minX && x < HILL.maxX && z > HILL.minZ && z < HILL.maxZ, reserved: CLEAR, shut: [], piles: [] });
