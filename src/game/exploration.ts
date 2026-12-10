export interface Position { x:number; y:number }
export type Tile = 'tree'|'grass'|'path'|'water'|'building'|'npc'|'item';
export const MAP_WIDTH=11,MAP_HEIGHT=8;
export function tileAt(x:number,y:number,biome:string):Tile{
 if(x===5&&y===0)return 'building';
 if(x===0||x===MAP_WIDTH-1||y===0||y===MAP_HEIGHT-1)return 'tree';
 if(x===3&&y===4)return 'npc';
 if(x===8&&y===2)return 'item';
 if(x===5||y===4)return 'path';
 if(['water','electric'].includes(biome)&&x>7&&y>4)return 'water';
 return 'grass';
}
export function walkPosition(pos:Position,dx:number,dy:number,biome:string):Position{
 const x=pos.x+dx,y=pos.y+dy;
 if(x<0||y<0||x>=MAP_WIDTH||y>=MAP_HEIGHT||Math.abs(dx)+Math.abs(dy)!==1)return pos;
 const tile=tileAt(x,y,biome);
 return tile==='tree'||tile==='water'?pos:{x,y};
}
