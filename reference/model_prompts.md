# Models to make with Tripo AI

These are the models the game uses now. Until a file exists, the game shows a coloured placeholder, so make them in any order.

**How to make each one**

1. Paste the prompt into ChatGPT to get a reference image.
2. In Tripo AI, use image to 3D with textures on. Keep it under 50,000 triangles.
3. Export it as GLB, with no base or stand under the object.
4. Save it in `models/` with exactly the file name shown: all lowercase, with underscores.
5. Open the game with `#assets` at the end of the address (for example http://localhost:8080/#assets) and check that it shows in green, fits its box and faces you.

Every model is shrunk or grown to fit by the game, so its size in Tripo doesn't matter. If one faces the wrong way, tell me and I'll turn it in `src/render/assets.config.js`.

The style line at the end of every prompt keeps them matching `reference/concept.png`.

---

## worm_head.glb
The Worm's head, with its face. **Fits:** 1 × 1 × 1 tile, centred. **Faces:** the camera.

> A single cute plush caterpillar head, round like a soft ball, pale lilac felt with visible hand stitching, two small shiny black eyes, a tiny smile, soft pink cheeks and two very short stubby antennae. Only the head, no body. Cozy hand-painted storybook style, warm soft colours, matte fabric texture. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

## worm_body.glb
One body segment, used for the middle and the tail. **Fits:** 0.9 × 0.9 × 0.9, centred. **Faces:** the camera (any side works).

> A single plush caterpillar body segment, a soft round felt ball in pale lilac, slightly darker than a pastel lilac, with a visible stitched seam around its middle and a few tiny embroidered dots. No face, no legs. Cozy hand-painted storybook style, warm soft colours, matte fabric texture. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

## crate.glb
The pushable crate. It must look lighter and newer than the ground. **Fits:** 0.94 cube, standing on the floor. **Faces:** the camera.

> A single small wooden crate made of light honey-coloured pine planks, with a diagonal brace on the front, a few nail heads and slightly rounded edges. It looks like it could be pushed. Cozy hand-painted storybook style, warm soft colours, matte painted wood. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

## thorns.glb
One tile of thorny vine. It is stretched sideways, so ends that are cut off cleanly join up best. **Fits:** 1 wide × 0.6 high × 0.8 deep, on the floor. **Faces:** the camera.

> A single short horizontal strip of twisted dark green bramble vine, low and wide, covered in sharp spikes with clearly red tips. It looks dangerous but not scary. It has no flowers and no soft leaves, and its ends are cut off cleanly. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

## creation_spot.glb
The Creation Spot: an embroidery hoop on a small easel. The game adds the glow itself. **Fits:** 1.2 wide × 1.5 high × 0.6 deep, on the floor. **Faces:** the camera (the round fabric face toward you).

> A single wooden embroidery hoop standing upright on a small wooden easel, with cream linen fabric stretched in the hoop and a simple embroidered flower with two leaves in the middle. Warm golden wood. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

## platform_block.glb
One ground tile. It must be a clean cube, or the game swaps it for a plain box with its texture. **Fits:** exactly 1 × 1 × 1, centred. **Faces:** the camera.

> A single perfect cube block made of old weathered dark brown wooden planks, with soft green moss growing along the top edge and a few iron corner brackets. It has straight sides and sharp corners, like one building block. Cozy hand-painted storybook style, warm soft colours, matte painted wood. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

## friend_button_object.glb
The Level 1 item: a lifeless sewing button. It is also the small copy that floats above the Worm's head. **Fits:** 0.9 cube, standing on the floor. **Faces:** the camera (the holes toward you).

> A single large round sewing button standing upright on its edge, soft cornflower blue, with four holes, a raised rim and a slightly worn painted look. It has no face. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

## friend_button_alive.glb
The same button, awake, as the friend on the win screen. Friends stack up at the end, so its bottom and top need to be flat. **Fits:** 0.9 cube, standing on the floor. **Faces:** the camera.

> A single cute living sewing button character, round and cornflower blue with four holes near the top, two small shiny black eyes, a happy smile, soft pink cheeks and tiny stubby feet. It has a flat bottom and a flat top so it could be stacked. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

---

## Background props (optional, make these last)

These sit behind the level as scenery. The game fades them a little so they never compete with the Worm. Keep every leaf soft and round: **no spikes or thorny shapes in decor**, so nobody mistakes a plant for thorns.

## decor_plant.glb
A potted plant on the floor. **Fits:** 1.4 wide × 1.8 high × 1.4 deep, centred. **Faces:** the camera.

> A single small terracotta flower pot with a soft bushy houseplant of round, smooth sage-green leaves, no spikes and no flowers. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

## decor_hanging_plant.glb
A hanging pot with trailing leaves (the game draws the cord above it). **Fits:** 1.2 wide × 2 high × 1.2 deep, centred. **Faces:** the camera.

> A single small round terracotta hanging pot with long trailing strands of small round sage-green leaves spilling down below it, no rope and no spikes. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

## decor_shelf.glb
A wall shelf with craft jars and spools. **Fits:** 3 wide × 1.6 high × 0.8 deep, centred. **Faces:** the camera.

> A single long wooden wall shelf, weathered brown wood, holding a row of glass jars with buttons, a few spools of thread in dusty pink and soft blue, and a small round-leaved plant. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

## decor_lamp.glb
A hanging lamp shade (the game draws the cord above it). **Fits:** 1.2 wide × 1.4 high × 1.2 deep, centred. **Faces:** the camera.

> A single old enamel pendant lamp shade in muted moss green, dome shaped, with a warm glowing bulb underneath and a short metal fitting on top, no cord. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

## decor_frame.glb
A framed embroidery sampler on the wall. It is very thin. **Fits:** 1.4 wide × 1.8 high × 0.15 deep, centred. **Faces:** the camera.

> A single small rectangular wooden picture frame holding cream linen with a simple cross-stitch flower embroidered in dusty pink and sage green. Flat, seen straight from the front. Cozy hand-painted storybook style, warm soft colours, matte. Centred, on a plain light grey background, no shadow, no text.

---

## friend_spool_object.glb
The Level 2 item: a lifeless spool of thread, also the small copy carried above the Worm. **Fits:** 0.9 cube, standing on the floor. **Faces:** the camera.

> A single wooden spool of thread standing upright, with round light wooden ends and dusty pink thread wound neatly around the middle, a loose thread end hanging down. It has no face. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

## friend_spool_alive.glb
The same spool, awake. Its bottom and top need to be flat so friends can stack. **Fits:** 0.9 cube, standing on the floor. **Faces:** the camera.

> A single cute living wooden spool of thread character standing upright, with round light wooden ends, dusty pink thread wound around the middle, two small shiny black eyes and a happy smile on the thread, soft pink cheeks and tiny stubby feet. It has a flat bottom and a flat top so it could be stacked. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

---

## friend_ribbon_object.glb
The Level 3 item: a lifeless ribbon bow, also the small copy carried above the Worm. **Fits:** 0.9 cube, standing on the floor. **Faces:** the camera.

> A single soft dusty pink satin ribbon tied in a neat bow, standing upright with its two tails hanging down, a small knot in the middle. It has no face. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

## friend_ribbon_alive.glb
The same ribbon, awake. Its bottom and top need to be flat so friends can stack. **Fits:** 0.9 cube, standing on the floor. **Faces:** the camera.

> A single cute living dusty pink ribbon bow character, with a round knot in the middle that has two small shiny black eyes, a happy smile and soft pink cheeks, the bow loops like little arms, and two short ribbon tails as feet. It has a flat bottom and a flat top so it could be stacked. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

## friend_safetypin_object.glb
The Level 4 item: a lifeless safety pin, also the small copy carried above the Worm. **Fits:** 0.9 cube, standing on the floor. **Faces:** the camera.

> A single closed silver safety pin standing upright on its round coiled end, slightly tarnished, with a small rounded clasp at the top. It has no face. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

## friend_safetypin_alive.glb
The same safety pin, awake. Its bottom and top need to be flat so friends can stack. **Fits:** 0.9 cube, standing on the floor. **Faces:** the camera.

> A single cute living silver safety pin character standing upright, with a round coiled spring as little feet, two small shiny black eyes, a happy smile and soft pink cheeks on its wider middle, and its clasp like a little hat. It has a flat bottom and a flat top so it could be stacked. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

Tripo note: pick the result where the pin is thick enough to read as one solid shape. Very thin wire often comes out broken or full of holes.

## friend_bead_object.glb
The Level 5 item: a lifeless bead, also the small copy carried above the Worm. **Fits:** 0.9 cube, standing on the floor. **Faces:** the camera.

> A single chunky round wooden bead painted honey yellow, slightly barrel shaped with a hole through the middle seen from the side, a little worn paint. It has no face. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

## friend_bead_alive.glb
The same bead, awake. Its bottom and top need to be flat so friends can stack. **Fits:** 0.9 cube, standing on the floor. **Faces:** the camera.

> A single cute living honey yellow wooden bead character, barrel shaped with flat top and bottom, two small shiny black eyes, a happy smile and soft pink cheeks, tiny stubby feet, the threading hole showing on top like a little crown. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

Tripo note: a bead is a simple shape, so it should come out clean. Check that the top really is flat, because the ending stacks the friends.

## friend_thimble_object.glb
The Level 6 item: a lifeless thimble, also the small copy carried above the Worm. **Fits:** 0.9 cube, standing on the floor. **Faces:** the camera.

> A single small metal sewing thimble standing upright on its open end, warm brass colour, covered in tiny dimples, with a smooth rolled rim at the bottom. It has no face. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

## friend_thimble_alive.glb
The same thimble, awake. Its bottom and top need to be flat so friends can stack. **Fits:** 0.9 cube, standing on the floor. **Faces:** the camera.

> A single cute living brass thimble character standing upright, dimpled all over, with two small shiny black eyes, a happy smile and soft pink cheeks on its front, and tiny stubby feet under its rolled rim. It has a flat bottom and a flat top so it could be stacked. Cozy hand-painted storybook style, warm soft colours, matte. Seen straight from the front, centred, on a plain light grey background, no shadow, no text.

Tripo note: pick the result where the dimples are painted on rather than real holes in the model. Check that the top really is flat, because the ending stacks the friends.
