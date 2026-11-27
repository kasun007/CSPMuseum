# Texture credits

Every texture set here is **CC0 1.0 Universal (public domain dedication)**. No attribution is required; it is recorded so the source of each file is known.

Each folder holds three 1024 × 1024 JPEG maps: `color.jpg` (sRGB), `normal.jpg` (OpenGL convention) and `roughness.jpg`. The files were re-saved at 82% JPEG quality to keep the walkthrough light. The fabric colour map was also desaturated and lifted, so each hall's wall colour can tint it.

| Folder | Used for | Source | Author / site | Licence |
| --- | --- | --- | --- | --- |
| `marble/` | Hall 4–6 floors, dado, beams, plinths, busts, entrance stone | [Marble 012](https://ambientcg.com/view?id=Marble012), 1K-JPG | ambientCG | [CC0 1.0](https://docs.ambientcg.com/license/) |
| `travertine/` | Hall 1 floor, rotunda floor ring | [Travertine 009](https://ambientcg.com/view?id=Travertine009), 1K-JPG | ambientCG | [CC0 1.0](https://docs.ambientcg.com/license/) |
| `parquet/` | Hall 3 floor (oak parquet) | [Wood Floor 051](https://ambientcg.com/view?id=WoodFloor051), 1K-JPG | ambientCG | [CC0 1.0](https://docs.ambientcg.com/license/) |
| `concrete/` | Hall 7 floor and walls (polished concrete) | [Concrete 034](https://ambientcg.com/view?id=Concrete034), 1K-JPG | ambientCG | [CC0 1.0](https://docs.ambientcg.com/license/) |
| `fabric/` | Hall 4 wall covering (damask), tinted per hall | [Quatrefoil Jacquard Fabric](https://polyhaven.com/a/quatrefoil_jacquard_fabric), 1k JPG | Poly Haven | [CC0 1.0](https://polyhaven.com/license) |
| `stone/` | Hall 1 and 2 walls, Hall 2 floor, rotunda walls, stone benches | [Marble 01](https://polyhaven.com/a/marble_01) (cut limestone blocks), 1k JPG | Poly Haven | [CC0 1.0](https://polyhaven.com/license) |

Downloaded 27 November 2026.

## How the walkthrough uses them

`texSet(name)` in `index.html` gives every material a drawn fallback first, then swaps in these images when they load. If a folder is missing, the hall keeps the drawn texture.

Lightweight mode loads only `color.jpg`. UVs are in world metres, so one texture tiles evenly across walls and floors of any size.

To replace a set, keep the folder name and the three file names. Then record the new source and licence here. Use only CC0 or public-domain sets.
