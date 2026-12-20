# Alpenglow and the project house

Open [Alpenglow.blend](Alpenglow.blend) in Blender 5.2 or newer. The **Portfolio house** collection contains the gallery building on the same site as the web version. The base scene also includes the valley, lake with wave shape keys, trees, cabins, a rigged rabbit and a sample of the meadow. Image textures are packed.

The starter's eight editable sources are [Rabbit](Rabbit.blend), [Cabin](Cabin.blend), [Cabin doors](CabinDoors.blend), [Fir](Fir.blend), [Boat](Boat.blend), [Zipline](Zipline.blend), [Shop](Shop.blend) and [Vines](Vines.blend). The boat, zipline, shop, cabin doors and vines are separate from the base scene. The web app assembles the interactive objects, gallery displays, entrance door and glass hall at runtime.

The browser loads [models and textures](../../../public/alpenglow/) separately. Saving a Blender file leaves the web assets unchanged. Preserve model names, pivots, scale and rigging when exporting replacements. The house uses the existing [gallery model](../../../public/models/house-gallery/living-room-open.glb). Its position, rotation and scale are defined in [site.js](../../../components/Space/alpenglow/site.js).

To regenerate the assembled file, first move your copy of `Alpenglow.blend` somewhere safe. The script refuses to overwrite it. Run the following from the repository root with Node.js, installed project dependencies and Blender on PATH.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/alpenglow-scene.py
```

## Starter credits

- [White Pet Rabbit](https://mint.gg/free-3d-models/white-pet-rabbit) by Mint, CC0. The starter adds a rig, vertex weights and fur.
- Poly Haven CC0 ground materials include [Grass Ground](https://polyhaven.com/a/grass_ground), [Leafy Grass](https://polyhaven.com/a/leafy_grass), [Rock Ground](https://polyhaven.com/a/rock_ground) and [Rocky Terrain](https://polyhaven.com/a/rocky_terrain).
- Cabin materials include [Wood Planks](https://polyhaven.com/a/wood_planks) by Amal Kumar and [Raw Plank Wall](https://polyhaven.com/a/raw_plank_wall) by Dimitrios Savva, both from Poly Haven under CC0.
