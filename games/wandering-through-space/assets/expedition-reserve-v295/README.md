# Expedition Reserve cassette — original fictional game art (unqualified)

Original Blender carrier frame, protective trim, feet, cosmetic retention
loops, carrying handle and identification stencil created for X HORIZON.
The frame is not a pressure vessel design, engineering instruction, or real
equipment certification. Gameplay quantities are fictional and do not refer
to physical capacity. The original tank and battery meshes/materials are
loaded by the existing native equipment modules at runtime, unmodified except
for rigid art transforms. Their credit remains in
`../equipment/equipment-credits-v110.mjs`. Source HAB and Surveyor locker
credits remain in `../habitat/CREDITS.md` and `../locker/CREDITS.md`.
No source stock items are removed or counted twice.

Author credit: X HORIZON game project / original assistant-authored carrier
frame, Blender 4.3. Editable low/high .blend frames and matching exported GLB.
The exact fixture already includes original native tank and battery geometry;
the .blend contains only the newly authored original frame (no duplicate
native equipment asset). Generator: `asset-tools/build-reserve-cassette-v295.py`.

Game metres Y-up; front +Z local. HAB storage bench front mount
[-24.85,1.0302,2.060], Surveyor locker top [0,1.7341,4.33], both yaw π.
Actual support surfaces of original meshes 1.0301m (ceramic worktop) and
1.7340m (anodized locker), 15 actual ray samples each, both low/high tiers.
Actual capsule-legal approach [-24.85,1.55] or [0,3.72]. Local grip
[0,.129,.133], quaternion Z -90°; actual physical source handle.
Approximate complete cassette 0.780×0.271×0.255m, no scale modification to
original source equipment. Low 5,799 total triangles (2,080 native tank,
1,932 native battery, remaining frame); high 23,856 total triangles.
New GLB bytes only; existing equipment imports remain independently demand
loaded. No runtime stock, action, owner, save, or scene hook included.
Static markings and native decorative strips do not indicate actual quantities.

Native source fixture `node tests/reserve-source-fit-v295.mjs` verifies
actual support, grip ray, original stock source bounds, walk predicates,
source exact equipment identity and disposal. Direct source assembly preview
is separate from user-controlled carry or transactional gameplay; those must
be independently verified before activation. No public live deployment.
