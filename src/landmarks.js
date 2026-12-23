import {build} from './landmarks/build.js';
import {gate,temple} from './landmarks/chinese.js';
import {traimit} from './landmarks/thai.js';
import {station} from './landmarks/station.js';

// Local +z is the front. Yaws follow the long edges of the OSM footprints,
// except the gates (road tangents) and Mangkon (compound and approach).
const sites = [
    ['Chinatown Gate',409,368,Math.atan2(36,111),[342812020],gate],
    ['Wachirathamrong Gate',340.22,42,.29,[],b=>gate(b,true)],
    ['Wat Traimit',459,311,.17,[342811168,1365347016],traimit],
    ['Wat Mangkon Kamalawat',41,-335,-.55,[],temple],
    ['MRT Wat Mangkon Exit 1',119,-146,Math.PI-.66,[905030445],station],
    ['MRT Wat Mangkon Exit 2',70,-186,Math.PI-.67,[905030446],b=>station(b,true)],
    ['Leng Buai Ia Shrine',37,-175,-2.08,[905030441],b=>temple(b,true)]
];

export const landmarkBuildingIds=sites.flatMap(site=>site[4]);

export function createLandmarks(options={}) {
  return sites.map(site=>build(...site,options));
}
