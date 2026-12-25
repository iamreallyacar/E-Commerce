"""Batch-export Product collections from hoshizora-camp-supply/models/*.blend to public/models/*.glb.

Usage:
    blender --background --python scripts/export-models.py
    blender --background --python scripts/export-models.py -- --only prod-led-lantern prod-titanium-mug
"""

import os
import sys
from pathlib import Path

import bpy


ROOT = Path(__file__).resolve().parent.parent
MODELS_DIR = ROOT / "hoshizora-camp-supply" / "models"
OUT_DIR = ROOT / "public" / "models"


def parse_only_args() -> set[str]:
    if "--" not in sys.argv:
        return set()
    args = sys.argv[sys.argv.index("--") + 1 :]
    only: set[str] = set()
    i = 0
    while i < len(args):
        if args[i] == "--only":
            i += 1
            while i < len(args) and not args[i].startswith("--"):
                only.add(args[i].removesuffix(".blend"))
                i += 1
        else:
            i += 1
    return only


def collect_product_objects(collection: bpy.types.Collection) -> list[bpy.types.Object]:
    found: dict[str, bpy.types.Object] = {}
    for obj in collection.all_objects:
        if obj.type in {"MESH", "CURVE", "FONT", "SURFACE", "META"}:
            found[obj.name] = obj
    return list(found.values())


def export_blend(blend_path: Path, out_path: Path) -> tuple[bool, str]:
    bpy.ops.wm.open_mainfile(filepath=str(blend_path))

    product_col = bpy.data.collections.get("Product")
    if product_col is None:
        return False, "Missing 'Product' collection"

    objs = collect_product_objects(product_col)
    if not objs:
        return False, "No exportable geometry in 'Product' collection"

    bpy.ops.object.select_all(action="DESELECT")
    for obj in objs:
        obj.hide_viewport = False
        obj.hide_set(False)
        obj.select_set(True)

    bpy.context.view_layer.objects.active = objs[0]

    non_mesh = [obj for obj in objs if obj.type != "MESH"]
    if non_mesh:
        bpy.ops.object.select_all(action="DESELECT")
        for obj in non_mesh:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = non_mesh[0]
        bpy.ops.object.convert(target="MESH")

    objs = [
        obj
        for obj in product_col.all_objects
        if obj.type == "MESH"
    ]
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objs:
        obj.hide_viewport = False
        obj.hide_set(False)
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]

    out_path.parent.mkdir(parents=True, exist_ok=True)

    bpy.ops.export_scene.gltf(
        filepath=str(out_path),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
        export_extras=False,
        export_cameras=False,
        export_lights=False,
        export_animations=False,
        export_texcoords=True,
        export_normals=True,
    )

    size_kb = out_path.stat().st_size / 1024.0
    return True, f"{len(objs)} meshes, {size_kb:.1f} KB"


def main() -> int:
    if not MODELS_DIR.is_dir():
        print(f"Models directory not found: {MODELS_DIR}", file=sys.stderr)
        return 1

    only = parse_only_args()
    blend_files = sorted(MODELS_DIR.glob("*.blend"))
    if only:
        blend_files = [p for p in blend_files if p.stem in only]

    if not blend_files:
        print("No .blend files matched.", file=sys.stderr)
        return 1

    OUT_DIR.mkdir(parents=True, exist_ok=True)

    exported = 0
    failed: list[tuple[str, str]] = []
    total_bytes = 0

    for blend_path in blend_files:
        out_path = OUT_DIR / f"{blend_path.stem}.glb"
        try:
            ok, msg = export_blend(blend_path, out_path)
            if ok:
                exported += 1
                total_bytes += out_path.stat().st_size
                print(f"[OK] {blend_path.stem}.glb ({msg})")
            else:
                failed.append((blend_path.stem, msg))
                print(f"[FAIL] {blend_path.stem}: {msg}", file=sys.stderr)
        except Exception as exc:
            failed.append((blend_path.stem, str(exc)))
            print(f"[FAIL] {blend_path.stem}: {exc}", file=sys.stderr)

    total_mb = total_bytes / (1024.0 * 1024.0)
    print(f"Summary: {exported}/{len(blend_files)} exported, {len(failed)} failed, total {total_mb:.2f} MB")
    return 0 if not failed else 1


if __name__ == "__main__":
    raise SystemExit(main())
