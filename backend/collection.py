"""Curated mechanics. Archive IDs refer to docs/archive/files.txt."""

from typing import Any

entries: dict[str, tuple[str, str, str, dict[str, Any]]] = {}
references: dict[str, str] = {}


def add(key: str, title: str, group: str, ref: str, description: str, **params: Any):
    if key in entries:
        raise ValueError(key)
    entries[key] = (title, group, description, params)
    references[key] = ref


add(
    "propeller",
    "S-Curve Splitter",
    "Machines",
    "A003 · A004 · A032 · A033",
    "Choose the paddle shape and arm count. Each strike splits a ready marble. Pack the chamber to break the rim.",
    goal="Fill & burst",
    count=80,
    paddle="Original",
    paddle_color="Palette",
    arms=2,
    speed=1.8,
    bend=0.85,
    gravity=185,
    radius=8,
)
add(
    "planetary",
    "Planetary Mill",
    "Machines",
    "A011 · A034",
    "One marble starts the chain. Gear hits split it into two. Fill the chamber to shatter the rim.",
    goal="Fill & burst",
    count=96,
    arms=3,
    speed=1.2,
    gravity=250,
    bounce=0.94,
)
add(
    "geneva",
    "Indexed Star",
    "Machines",
    "A007 · A036",
    "Each stroke of the indexing wheel can split a marble. Fill the drum to blow the rim apart.",
    goal="Fill & burst",
    count=44,
    arms=6,
    speed=1.6,
    gravity=180,
)
add(
    "scissor",
    "Scissor Storm",
    "Machines",
    "A031 · A050 · A328",
    "Counter-rotating blades split passing marbles until the packed arena bursts.",
    housing="Round",
    goal="Fill & burst",
    count=84,
    arms=3,
    speed=1.4,
    gravity=280,
)
add(
    "vice",
    "Twin Pistons",
    "Machines",
    "B001",
    "Marbles split on the opposing jaws. Pack all four quadrants to rupture the drum.",
    goal="Fill & burst",
    count=88,
    speed=1.3,
    stroke=190,
    gravity=220,
)
add(
    "anvil",
    "Stamping Bed",
    "Machines",
    "A305",
    "Impacts on the ram and anvil split marbles until the packed chamber bursts.",
    goal="Fill & burst",
    count=62,
    speed=1.5,
    stroke=200,
    gravity=420,
    bounce=0.92,
)
add(
    "cross_press",
    "Cross Vice",
    "Machines",
    "B003",
    "Four pistons split marbles and squeeze them toward the corners until the rim breaks.",
    goal="Fill & burst",
    count=72,
    speed=1.1,
    stroke=144,
    gravity=100,
)
add(
    "iris",
    "Iris Lock",
    "Machines",
    "A308",
    "Radial pistons clone marbles on impact. Fill the chamber to break the ring.",
    goal="Fill & burst",
    count=66,
    arms=6,
    speed=1.1,
    stroke=150,
)
add(
    "pendulum_hammer",
    "Wrecking Pendulum",
    "Machines",
    "A178 · A314",
    "Each strike of the swinging hammer can split a marble. Fill the basin to shatter its rim.",
    goal="Fill & burst",
    count=58,
    speed=1.8,
    gravity=375,
    bounce=0.96,
)
add(
    "shrink",
    "Closing Time",
    "Machines",
    "A152 · A304 · A329",
    "Each contraction puts the marbles at risk of elimination on impact.",
    count=48,
    speed=1.25,
    stroke=183,
    bounce=0.96,
)
add(
    "binary",
    "Binary Slingshot",
    "Fields",
    "Binary study",
    "Two orbiting attractors exchange passing satellites.",
    count=64,
    pull=100,
    speed=0.75,
    radius=5,
)
add(
    "quadrupole",
    "Four Poles",
    "Fields",
    "Field study",
    "Two attractors and two repulsors stretch the cloud across rotating axes.",
    count=72,
    pull=75,
    speed=0.55,
    radius=5,
)
add(
    "repulsor",
    "Pulse Magnet",
    "Fields",
    "A081",
    "A pulsing repulsive charge sweeps the drum and kicks nearby bodies outward.",
    count=50,
    pull=95,
    speed=1.6,
    radius=6,
)
add(
    "gravity_clock",
    "Gravity Clock",
    "Fields",
    "A167",
    "Gravity steps through clock positions, carrying the crowd around the rim.",
    count=64,
    gravity=630,
    speed=1.4,
    arms=8,
    bounce=0.88,
)
add(
    "accretion",
    "Event Horizon",
    "Fields",
    "A150 · A134-4",
    "Orbiting dust falls into a growing central well. Choose recycling and a supernova, or permanent absorption in a tilted accretion disk.",
    count=90,
    pull=90,
    radius=4,
    speed=1.4,
    accretion_mode="Recycle",
)
add(
    "nested_escape",
    "Shell Break",
    "Escape",
    "A037-2 · A037-3 · B067-1 · B067-2",
    "Each successful passage shatters one shared rotating shell.",
    shell_layout="Independent",
    radius=9,
    count=4,
    rings=7,
    speed=1.5,
    gap=66,
    gravity=155,
)
add(
    "sieve",
    "Four Way Sieve",
    "Escape",
    "",
    "Rotating apertures open simultaneously around the drum.",
    count=42,
    arms=4,
    speed=1.3,
    gap=40,
    gravity=285,
)
add(
    "shutter",
    "Blink Gate",
    "Escape",
    "B046 · A156 remake-v2",
    "An indexed gate breathes shut between short escape windows.",
    count=22,
    speed=1.7,
    gap=94,
    gravity=220,
)
add(
    "slalom",
    "Sliding Staircase",
    "Courses",
    "A100",
    "Drop through a stack of shifting slots. Each crossing rings a note.",
    count=9,
    rows=6,
    gap=106,
    gravity=620,
    speed=1.7,
)
add(
    "duel",
    "Tower Duel",
    "Courses",
    "A106",
    "Independent sliding gates stall two teams racing to the bottom.",
    count=6,
    rows=5,
    gap=88,
    gravity=540,
    speed=1.4,
)
add(
    "switchback",
    "Switchback",
    "Courses",
    "A094 · A109 · A116",
    "Marbles roll down alternating inclined shelves and spill off their tips.",
    count=24,
    rows=6,
    gravity=680,
    bounce=0.76,
    radius=8,
)
add(
    "pinball",
    "Pinball Bloom",
    "Courses",
    "A101 · A113",
    "Shifting bumpers launch falling marbles through a staggered field.",
    count=28,
    rows=6,
    speed=2,
    gravity=555,
)
add(
    "hourglass",
    "Hourglass",
    "Courses",
    "A217 · A235 · A246 remake-v2",
    "Twin slopes funnel falling beads through a narrow throat.",
    count=86,
    gravity=480,
    gap=54,
    bounce=0.78,
    radius=6,
)
add(
    "multiplier",
    "Power Drop",
    "Courses",
    "A341–350 remake-v2",
    "Balls multiply as they drop through successive gates. Count how many reach the reservoir.",
    gate_route="Classic",
    gate_factors="Seeded",
    gate_reverse=False,
    gate_turns=4,
    count=96,
    rows=6,
    gravity=445,
    radius=6,
)
add(
    "cascade",
    "Harp Steps",
    "Sound",
    "A272 · A282 · A293 · A115 remake-v2",
    "Moving hammers strike staggered bars in a pentatonic cascade.",
    count=13,
    speed=1.2,
    spread=0.72,
    pendulum_keys=False,
)
add(
    "music_box",
    "Pin Drum",
    "Sound",
    "A172 studio · A299",
    "A rotating pin cylinder plucks tuned keys as pins cross the comb.",
    count=24,
    arms=8,
    speed=1.5,
)
add(
    "chime",
    "Crystal Bells",
    "Sound",
    "A271 · A277 · A288",
    "Balls strike a circular bank of bells. Each bell carries its own pitch.",
    count=6,
    arms=8,
    gravity=104,
    bounce=1.0,
)
add(
    "brick",
    "Rainbow Break",
    "Demolition",
    "B070-1 · B070-2 · A076-1 · A076-2 · A090-1 · A090-2 · A090-4 · A185",
    "Each brick releases another ball into the clearing sky.",
    wall_mode="Classic",
    brick_shape="Wall",
    count=64,
    tiles=14,
    speed=1.45,
    radius=6,
)
add(
    "heart",
    "Heartbreaker",
    "Demolition",
    "B071-1 · B071-2 · A109 remake-v2",
    "Break a pixel heart one strike at a time. Its fragments join the attack.",
    wall_mode="Classic",
    count=74,
    tiles=15,
    speed=1.5,
    radius=6,
)
add(
    "diamond",
    "Double Impact",
    "Demolition",
    "B078-1 · B078-2",
    "Crack each diamond tile first, then hit it again to release a new ball.",
    wall_mode="Classic",
    count=58,
    tiles=13,
    speed=2.3,
    radius=7,
)
add(
    "brick_orbit",
    "Core Breach",
    "Demolition",
    "B080-1 · B080-2 · A188",
    "Clear concentric shields from the inside out with ricocheting shards.",
    wall_mode="Classic",
    count=42,
    rings=4,
    speed=1.9,
    radius=6,
)
add(
    "infection",
    "Patient Zero",
    "Competition",
    "B069-1 · B069-2 · B075-1 · B075-2",
    "A single red carrier spreads through contact with a recharge delay.",
    formation="Orbit",
    count=85,
    speed=1.25,
    cooldown=0.45,
)
add(
    "rps",
    "Three Kingdoms",
    "Competition",
    "A321–330 remake-v2",
    "Three factions convert opponents on contact. Palette color one beats two, two beats three and three beats one.",
    rps_arena="Classic",
    lone_team="Balanced",
    count=90,
    speed=1.2,
    cooldown=0.28,
)
add(
    "fusion",
    "Pair Reactor",
    "Fusion",
    "A121 · A129 · B271–280 · B291–300",
    "Equal ranks fuse into larger numbered orbs. Or combine teams in a knockout tally and reveal the majority.",
    fusion_vessel="Classic",
    circuit_path="Braid",
    circuit_teams="Mint Pink",
    team_margin=1,
    feed_pattern="Center",
    bumper_count=0,
    min_rank=1,
    max_rank=2,
    tilt_force=0,
    count=18,
    gravity=520,
    bounce=0.83,
    radius=12,
)
add(
    "absorb",
    "Mass Collector",
    "Fusion",
    "A124 · A134 · A149",
    "A roaming collector grows with every particle it swallows.",
    count=55,
    speed=1.5,
    radius=7,
)
add(
    "ellipse",
    "Twin Foci",
    "Optics",
    "A201 remake-v2",
    "Rays leaving one focus of an ellipse converge at the opposite focus.",
    count=60,
    speed=1.4,
    spread=0.76,
    radius=4,
)
add(
    "parabola",
    "Solar Furnace",
    "Optics",
    "B090",
    "A parabolic dish concentrates parallel rays at its focus.",
    dish_mode="Continuous",
    count=55,
    speed=1.4,
    radius=4,
)
add(
    "prism",
    "Prism Fan",
    "Optics",
    "A261 · A123 studio",
    "Split a beam into a spectrum or recombine the rays into white light.",
    prism_mode="Split",
    count=42,
    speed=1.6,
    spread=0.8,
    radius=4,
)
add(
    "mirror",
    "Mirror Vault",
    "Optics",
    "A253 · A343 · A359",
    "Reflect a ray through repeated mirrored sectors of a circular vault.",
    count=3,
    arms=6,
    speed=1.4,
    radius=5,
)
add(
    "fountain",
    "Spark Fountain",
    "Particles",
    "A219 · A250 · A252",
    "A swivelling nozzle launches ballistic arcs under gravity.",
    count=80,
    gravity=535,
    speed=2.1,
    radius=5,
)
add(
    "fireworks",
    "Supernova",
    "Particles",
    "A246 · A269 · A360",
    "A compact burst expands into a falling crown, then reignites at a new location.",
    count=94,
    gravity=155,
    speed=1.2,
    radius=5,
)
add(
    "warp",
    "Warp Tunnel",
    "Particles",
    "A262 · A305 remake-v2",
    "Perspective accelerates stars from a vanishing point to the edge.",
    count=95,
    speed=1.3,
    radius=4,
)
add(
    "aurora",
    "Aurora Tide",
    "Particles",
    "A241 · A254 · A263",
    "Interfering sine waves carry glowing threads across the stage.",
    count=88,
    speed=1.8,
    arms=3,
    radius=4,
)
add(
    "lorenz",
    "Butterfly Attractor",
    "Geometry",
    "A355",
    "Integrate the Lorenz system and trace the two lobes in projection.",
    count=36,
    speed=1.3,
    radius=4,
)
add(
    "lissajous",
    "Laser Harp",
    "Geometry",
    "A347 · A220 remake-v2",
    "Two frequencies braid a changing knot as their phase shifts.",
    count=56,
    arms=3,
    speed=1.1,
    radius=4,
)
add(
    "bloom",
    "Petal Engine",
    "Geometry",
    "A352 · A095 arcade",
    "A rolling circle traces a spinning epicycloid.",
    count=62,
    arms=5,
    speed=1.1,
    radius=5,
)
add(
    "loom",
    "Chord Loom",
    "Geometry",
    "A081 arcade",
    "A moving multiplication table stretches chords between points on a circle.",
    count=80,
    speed=1.6,
    radius=4,
)
add(
    "helix",
    "Twin Helix",
    "Geometry",
    "A101 remake-v2 · A286 remake-v2",
    "Counterphased beads wind around a tilted axis with depth-dependent scale.",
    count=80,
    arms=3,
    speed=1.7,
    radius=6,
)
add(
    "bead_wave",
    "Saturn Wave",
    "Geometry",
    "A281–300 remake-v2",
    "Projected rings of beads oscillate at successively higher frequencies.",
    bead_layout="Classic",
    arms=4,
    spread=0.2,
    count=100,
    rings=7,
    speed=1.4,
    radius=6,
)
add(
    "heart_echo",
    "Pulse Heart",
    "Geometry",
    "A262–280 remake-v2",
    "Fill a shape with moving outlines, build a pulsing heart or light the charge meter.",
    contour_shape="Classic",
    arena_turn=0,
    layer_count=18,
    arms=5,
    plug_charge=False,
    count=64,
    rings=8,
    speed=1.7,
    radius=4,
)
add(
    "spiral",
    "Spiral Chase",
    "Geometry",
    "A340 · A353 · A331 remake-v2",
    "Trace an Archimedean spiral as a wave races from the hub to its rim.",
    pinwheel=False,
    count=75,
    arms=5,
    speed=1.3,
    radius=4,
)
add(
    "orbit_race",
    "Orbit Sprint",
    "Race",
    "A151 · A046 arcade · A060 arcade · A074-1 · A074-2 · A088-1 · A088-2",
    "Race three laps on lobed or diamond lanes. The first finisher takes the crown.",
    race_track="Lobes",
    count=6,
    arms=4,
    speed=1.5,
    radius=8,
)
add(
    "lift",
    "Lift Race",
    "Race",
    "B099 · B109 · B119 · B129",
    "Race to the top or compare sorted and mixed batches of riders returning to ground.",
    dispatch_mode="Sprint",
    rows=10,
    count=5,
    speed=1.6,
    radius=11,
)
add(
    "sprint",
    "Midnight Grand Prix",
    "Race",
    "B351–360",
    "Twelve month markers surge down the track. Watch the leader change before the finish.",
    count=12,
    speed=1.8,
    radius=12,
)
add(
    "thread",
    "Last Thread",
    "Competition",
    "A221–240 remake-v2 and remake-v3",
    "Rivals sever each other’s tethers. A new round starts with the last survivor.",
    team_set="Classic",
    arena_turn=0,
    flag_teams=False,
    countries="",
    arena_sides=0,
    count=6,
    speed=1.2,
    arms=3,
    radius=12,
)
add(
    "domino",
    "Chain Reaction",
    "Demolition",
    "A181 · A143 studio · B091",
    "A falling line of tiles races around the turns of a serpentine course.",
    chain_mode="Classic",
    turn_steps=0,
    bridge_below=False,
    bridge_row=0,
    bridge_position=0.5,
    path_ratio=1.24,
    pink_speed=1.0,
    count=66,
    rows=6,
    speed=1.3,
    radius=5,
)
add(
    "shell_game",
    "Double Bluff",
    "Perception",
    "B261–270 · A103 studio",
    "Follow a card, a hidden token or two rows of cups through a seeded shuffle.",
    shuffle_pattern="Independent",
    shell_style="Cups",
    count=4,
    rounds=7,
    radius=13,
)
add(
    "gold_star",
    "Hidden Star",
    "Perception",
    "B281–290 · A306 remake-v2",
    "Memorize one light, then follow it through a rotating constellation.",
    star_pattern="Classic",
    star_lanes=2,
    count=16,
    rounds=5,
    radius=9,
)
add(
    "odd",
    "Odd One Out",
    "Perception",
    "B100 · B110 · A131 studio · A308 remake-v2",
    "Find the symbol pointing the wrong way before time runs out.",
    odd_mode="Original",
    ring_rows=False,
    center_dots=False,
    rows=7,
    tiles=9,
    speed=1.1,
    radius=8,
)
add(
    "rhythm",
    "Off Beat",
    "Perception",
    "B093 · B103 · B113 · A318 remake-v2",
    "One bouncing beat drifts out of sync. Spot its lane before the reveal.",
    rhythm_task="Classic",
    rounds=4,
    beat_shape="Ball",
    count=4,
    speed=1.7,
    spread=0.65,
    radius=14,
)
add(
    "barcode",
    "Barcode Beats",
    "Sound",
    "B095 · B105 · B115",
    "Read the skyline as a sequence of notes. Bar height sets the pitch.",
    bar_style="Original",
    count=23,
    speed=1.2,
    radius=6,
)
add(
    "blink",
    "Wink on Beat",
    "Sound",
    "B341–350",
    "Incoming cues trigger left, right or paired winks on a hand-drawn face.",
    feather_sneeze=False,
    blink_face="Classic",
    blink_pattern="Mixed",
    blink_beats=15,
    rounds=10,
    radius=12,
)
add(
    "breath",
    "Quiet Orbit",
    "Focus",
    "A301 remake-v2 · A303 remake-v2",
    "A luminous breathing guide expands and contracts in steady cycles.",
    breath_mode="Classic",
    rounds=2,
    arms=9,
    radius=6,
)
add(
    "vault",
    "Safecracker",
    "Focus",
    "A116 remake-v2 · A165 remake-v2",
    "Watch three counter-rotating notches converge on the same mark.",
    rings=3,
    rounds=3,
    radius=9,
)
add(
    "alignment",
    "Dead Center",
    "Focus",
    "A102 remake-v2 · A158 remake-v2 · A175 remake-v2",
    "Pause when the sliding indicators all cross the highlighted band.",
    alignment_mode="Tracks",
    count=4,
    rounds=4,
    radius=12,
)

add(
    "one_line",
    "One Stroke",
    "Puzzles",
    "B092 · B102 · A104 studio",
    "Trace the diagram without retracing an edge. A single pen reveals the solution.",
    stroke_layout="Deck",
    tiles=13,
    rounds=2,
    radius=9,
)
add(
    "fit",
    "Missing Piece",
    "Puzzles",
    "B094 · B104",
    "Which of three silhouettes matches the falling piece? Watch it slide into the cutout.",
    fit_motion="Slide",
    rounds=2,
)
add(
    "contrast",
    "Twin Shades",
    "Illusions",
    "B096 · B106",
    "Compare identical colors against different surrounds and watch them converge.",
    separate_panels=False,
    cyan_panels=False,
    contrast_mode="Panels",
    rounds=2,
    stroke=160,
)
add(
    "parallel",
    "Café Wall",
    "Illusions",
    "B096 series · A125 studio",
    "Offset checkerboard courses make parallel mortar lines appear to tilt. The grid realigns each cycle.",
    radial_gauge=False,
    breathing_floor=False,
    rows=8,
    rounds=2,
)
add(
    "size_trick",
    "Size Trap",
    "Illusions",
    "B096 series · B116",
    "Two equal discs sit among different sized neighbors. Watch the measuring lines appear.",
    size_layout="Horizontal",
    arms=6,
    rounds=2,
)
add(
    "tile_count",
    "Count the Lights",
    "Puzzles",
    "B097 · B107 · B117",
    "Count lit cells, blinking eye pairs, or compare two groups of tiles before they regroup.",
    count_mode="Lights",
    tile_layout="Classic",
    equal_groups=False,
    left_columns=0,
    right_columns=0,
    tie_rows=0,
    tiles=8,
    rounds=2,
)
add(
    "flag",
    "Flag Decoder",
    "Reveal",
    "B098 · B108 · B118",
    "Guess the flag before the reveal. Choose a region, difficulty or custom country pool.",
    flag_choices=False,
    tiles=12,
    rounds=2,
)
add(
    "memory",
    "Afterimage",
    "Puzzles",
    "A309 remake-v2 · A310 remake-v2",
    "Memorize the grid. Find the cell that flips during the blackout.",
    memory_mode="Classic",
    attention_size=4,
    tiles=8,
    rounds=2,
)
add(
    "landscape",
    "Ink Horizon",
    "Reveal",
    "B301–310 · A157 studio",
    "Overlapping ink drops expose a moving mountain sunset and its reflection.",
    scene_subject="Classic",
    ink_style="Splashes",
    radius=9,
    count=38,
    rounds=2,
)
add(
    "pixel_cuts",
    "Cut to Reveal",
    "Reveal",
    "B311–340",
    "Successive cuts refine a pixelated picture. Guess the subject before the reveal.",
    cut_subject="Seeded",
    cut_pattern="Alternating",
    cut_grid="128",
    rounds=1,
)
add(
    "mosaic",
    "Pixel Orchard",
    "Reveal",
    "A200 studio",
    "Reassemble an original fruit illustration from sliding mosaic tiles and guess the fruit.",
    clear_tiles=False,
    inscription="COOL",
    tiles=14,
    rounds=2,
)
add(
    "pair",
    "Spark Pairs",
    "Particles",
    "A177 studio",
    "Twins arc toward a shared point, merge and burst into a new pair of lights.",
    arms=8,
    rounds=4,
    radius=9,
)
add(
    "gasket",
    "Triangle Dust",
    "Geometry",
    "A159 studio",
    "Build the triangle by plotting points or cutting smaller triangular openings.",
    cut_levels=0,
    rings=6,
    speed=1.4,
)
add(
    "orrery",
    "Clockwork Sky",
    "Geometry",
    "A198 studio · A181 studio",
    "Choose nested moons or an orbital alignment of concentric rings.",
    sky_mode="Moons",
    rings=14,
    arms=6,
    speed=1.4,
    radius=9,
)
add(
    "eclipse",
    "Totality",
    "Focus",
    "A107 studio",
    "A moving lunar silhouette covers a glowing sun. The chromosphere appears at totality.",
    transit=False,
    arms=10,
    rounds=2,
)
add(
    "snow",
    "Crystal Branches",
    "Geometry",
    "A118 studio · A186 studio",
    "Symmetric branches grow one fork at a time as a crystal turns in the air.",
    crystal_style="Classic",
    arms=6,
    rings=6,
    rounds=2,
)

add(
    "zipper",
    "Unzip the Dawn",
    "Scenes",
    "A101 studio",
    "Reveal a mountain sunrise with a zipper or horizontal roller.",
    roller_reveal=False,
    stitch=False,
    rounds=2,
    tiles=22,
)
add(
    "popcorn",
    "Kitchen Heat",
    "Scenes",
    "A105 studio",
    "Watch kernels pop in seeded order or score dough and bake a loaf until it steams.",
    bake_loaf=False,
    speed=1.0,
    kernel_finale="Classic",
    count=32,
    gravity=590,
    radius=12,
)
add(
    "rain",
    "Wrong Way Rain",
    "Scenes",
    "A108 studio",
    "Reverse a rainstorm or play a canopy of umbrellas with falling drops.",
    umbrella_rain=False,
    storm=False,
    count=82,
    rounds=3,
)
add(
    "false_spiral",
    "Concentric Trick",
    "Illusions",
    "A111 studio",
    "Alternating slanted segments create a spiral before resolving into concentric circles.",
    rings=9,
    rounds=2,
)
add(
    "beacon",
    "Lightkeeper",
    "Scenes",
    "A127 studio",
    "A lighthouse sweeps the waves. A gold sail flares when the beam crosses it.",
    beacon_sweep=False,
    rounds=3,
    arms=5,
)
add(
    "moire",
    "Dancing Combs",
    "Illusions",
    "A137 studio",
    "Two dense gratings turn against one another and generate moving interference bands.",
    comb_wave=False,
    tiles=18,
    rounds=2,
)
add(
    "web",
    "Silk Architect",
    "Scenes",
    "A144 studio",
    "Watch a spider connect the spokes of its web in a widening or inward spiral.",
    web_inward=False,
    arms=10,
    rings=7,
)
add(
    "tide",
    "Crest Rider",
    "Scenes",
    "A147 studio",
    "A sailboat pitches with the tangent of a traveling wave between moving wave layers.",
    storm_crossing=False,
    leaf_boat=False,
    count=38,
    speed=1.7,
    stroke=130,
)
add(
    "doors",
    "Door Within",
    "Illusions",
    "A162 studio",
    "A corridor of colored doors swings open one panel at a time as the camera advances.",
    door_eyes=False,
    rings=6,
    rounds=5,
)
add(
    "zero",
    "Stop at Zero",
    "Focus",
    "A170 studio",
    "A swinging needle sweeps past zero. Pause as the pointer hits the narrow target.",
    rounds=5,
    gap=28,
)
add(
    "straws",
    "Short Draw",
    "Puzzles",
    "A174 studio",
    "Choose a straw while the cup hides its length. The shortest one lights up on the lift.",
    arms=6,
    rounds=2,
)
add(
    "fireflies",
    "Lantern Jar",
    "Scenes",
    "A180 studio",
    "Lights drift and bounce inside a glass jar, gradually synchronizing their pulses.",
    count=42,
    radius=5,
    speed=1.4,
)
add(
    "sound_flower",
    "Harmonic Petals",
    "Sound",
    "A187 studio",
    "A rainbow of standing waves curls into a flower. Each chord advances the petal phase.",
    arms=7,
    rings=8,
    rounds=3,
)
add(
    "combination",
    "Word Reveal",
    "Puzzles",
    "A193 studio",
    "Reveal a hidden word with letter reels or a rotating cloud of pixels.",
    pixel_reveal=False,
    inscription="",
    rounds=2,
    speed=1.6,
)
add(
    "wrap",
    "Bubble Run",
    "Focus",
    "A196 studio",
    "A traveling pop front empties a sheet of bubbles. Each collapse sounds its own note.",
    tiles=9,
    rounds=2,
)


# The drive sets the contact geometry. Chamber owns splitting and pressure.
def drive(key: str, name: str, ref: str, rule: str, **params: Any):
    add(
        key,
        name,
        "Machines",
        ref,
        rule + " Pack the chamber to shatter the rim.",
        **dict(
            {
                "goal": "Fill & burst",
                "count": 84,
                "speed": 1.65,
                "gravity": 240,
                "radius": 8,
            },
            **params,
        ),
    )


drive(
    "scoop",
    "Bucket Wheel",
    "A001",
    "A rotating open cup lifts, splits and spills marbles.",
    gap=76,
    speed=1.35,
)
drive(
    "twin_gears",
    "Meshing Twins",
    "A002",
    "Two fixed shafts turn in opposite directions. Tooth strikes multiply the load.",
    arms=10,
)
drive(
    "spiral_mill",
    "Whirlpool Mill",
    "A005 · A020 · A064-3",
    "Coiled vanes split marbles along spiral channels and retract at capacity.",
    after_burst="Settle",
    arms=6,
    bend=1.4,
    speed=1.45,
    stroke=175,
)
drive(
    "eccentric",
    "Cam Crusher",
    "A006",
    "An off-axis disc multiplies marbles in a narrowing crescent before withdrawing.",
    stroke=154,
    speed=2.15,
)
drive(
    "screw_lift",
    "Auger Elevator",
    "A008",
    "Slanted flights lift and split marbles through a vertical shaft with open ends.",
    arms=5,
    bend=0.65,
)
drive(
    "split_rotor",
    "Double Orbit",
    "A009",
    "A clear lane separates two opposing sets of cloning blades.",
    arms=3,
    stroke=110,
)
drive(
    "pendulum_bank",
    "Pendulum Cascade",
    "A010",
    "A row of different-length bobs drifts out of sync. Each head can split a marble.",
    arms=7,
    stroke=152,
    speed=2.35,
)
drive(
    "bowl_press",
    "Mortar Press",
    "B002",
    "A plunger splits marbles against a curved bowl that catches falling debris.",
    stroke=204,
    gravity=400,
)
drive(
    "wedge_press",
    "Triangular Vise",
    "B004",
    "Pointed radial jaws split the crowd along their sloping faces.",
    arms=3,
    stroke=164,
)
drive(
    "wave_press",
    "Ripple Jaws",
    "B005 · B006",
    "Scalloped jaws multiply marbles and vent them along the seam. Opening angle sets the axis.",
    arms=4,
    bend=1.1,
    stroke=185,
    gap=90,
)
drive(
    "stack_press",
    "Accordion Press",
    "B007",
    "A tier of moving shelves between two plates splits the load into layers.",
    arms=3,
    stroke=144,
)
drive(
    "sieve_press",
    "Sifter Piston",
    "B008",
    "Two unequal pistons split marbles above and below a slotted floor. The chute vents upward.",
    arms=5,
    stroke=163,
)
drive(
    "crank_slice",
    "Crank Cutter",
    "B009",
    "A crank drives a sliding blade through an inclined chute. Hits on either edge multiply marbles.",
    stroke=148,
    bend=0.65,
)
drive(
    "pulse_die",
    "Breathing Die",
    "B010",
    "The contracting aperture clones marbles. The inner die keeps pumping after the outer shell breaks.",
    stroke=132,
    speed=1.92,
    radius=5,
)

drive(
    "rim_bells",
    "Bell Carousel",
    "A012",
    "A spinning bat ricochets marbles into a ring of musical cloning bumpers.",
    arms=8,
    stroke=116,
    gravity=20,
    speed=2.8,
)
drive(
    "prism_striker",
    "Prism Striker",
    "A013",
    "The faces of a solid spinning polygon flash and split marbles on impact.",
    arms=3,
    stroke=119,
    speed=2.4,
)
drive(
    "tip_wheel",
    "Hammer Tips",
    "A014 · A015 · A017 · A021",
    "Short arms concentrate impacts near the hub. Curvature controls the size of the cloning heads.",
    arms=3,
    bend=1.1,
    stroke=118,
    speed=2.9,
    gravity=410,
)
drive(
    "flywheel",
    "Rim Rider",
    "A016",
    "Clone marbles in the outer lane as raised studs sweep the edge of a closed wheel.",
    arms=4,
    stroke=132,
    speed=2.7,
)
drive(
    "pocket_wheel",
    "Pocket Wheel",
    "A018",
    "The open sectors between spokes catch marbles and split them against the next spoke.",
    arms=6,
    stroke=135,
    speed=2.3,
)
drive(
    "turbine",
    "Turbine Fan",
    "A019",
    "A fan of flared paddles scoops the load with its wide tips. Each hit can split a marble.",
    arms=8,
    stroke=134,
    bend=1.2,
    speed=2.6,
)
drive(
    "cup_press",
    "Back-to-Back Cups",
    "B011",
    "Moving concave pockets compress the load against the outside wall on the return stroke.",
    stroke=152,
    bend=1.25,
)
drive(
    "coil_press",
    "Coil Press",
    "B012",
    "Closing plates focus marbles into two jets through the poles. Hits split the load.",
    stroke=197,
    speed=1.35,
    gravity=440,
)
drive(
    "through_press",
    "Through Stamp",
    "B013",
    "A moving die crosses the central splitting shelf and recirculates marbles on the return stroke.",
    stroke=191,
    speed=1.35,
)
drive(
    "vent_press",
    "Side Vent Press",
    "B014",
    "Twin rams split and expel marbles through side slots into the outer lane.",
    stroke=199,
    gap=68,
)
drive(
    "toggle_press",
    "Toggle Press",
    "B015 · B016 · B017",
    "Long walls on reciprocating linkages split and squeeze the load through both ends before dropping it to the floor.",
    stroke=153,
    bend=0.8,
    speed=1.52,
    gravity=490,
)
drive(
    "funnel_press",
    "Funnel Driver",
    "B018",
    "A descending wedge pushes marbles down two inclined rails. Contacts split the stream at the throat.",
    stroke=195,
    gap=71,
    speed=1.56,
)
drive(
    "comb_press",
    "Comb Stamp",
    "B019",
    "A toothed ram meets a comb bed. Their teeth split a row of marbles into side streams.",
    stroke=197,
    arms=9,
    gravity=435,
)
drive(
    "pulse_ring",
    "Pulse Chamber",
    "B020",
    "Inward waves multiply marbles at a contracting boundary. The final pulse releases the load onto the floor.",
    stroke=192,
    speed=2.1,
    gravity=430,
)
drive(
    "elbow_wheel",
    "Hinged Star",
    "A022",
    "The outer links swing independently at the elbow of every rotating arm. Impacts split marbles.",
    arms=5,
    stroke=142,
    bend=1.1,
    speed=2.4,
)
drive(
    "springboard",
    "Rebound Deck",
    "A023",
    "Marble strikes depress a sprung platform between two sloping guides. The recoil kicks new pairs upward.",
    stroke=107,
    speed=1.6,
    gravity=515,
)
drive(
    "shutter_mill",
    "Camera Iris",
    "A024",
    "A funnel feeds marbles into the moving leaves of a circular shutter. Closing blades split marbles.",
    arms=9,
    stroke=133,
    speed=1.74,
)
drive(
    "escapement",
    "Anchor Escapement",
    "A025",
    "Two rocking pallets redirect incoming marbles onto a toothed wheel. Contact multiplies them.",
    arms=10,
    stroke=140,
    speed=2.2,
)
drive(
    "split_bed",
    "Alternating Stamps",
    "B021",
    "Two floor plates rise in opposite phases. Their shared edge transfers and splits marbles between halves.",
    stroke=138,
    speed=2.2,
    gravity=490,
)
drive(
    "rocker_jaw",
    "Rocking Crusher",
    "B022",
    "A hinged jaw pushes marbles against a stationary inclined face. Only space inside the hopper counts.",
    stroke=136,
    speed=2.35,
    gravity=510,
)
drive(
    "annulus",
    "Hub Squeeze",
    "B023",
    "A piston ring squeezes marbles against a fixed hub. Contacts multiply them in the annular lane.",
    stroke=157,
    speed=2.3,
    gravity=445,
)
drive(
    "diagonal_vice",
    "Diagonal Pinch",
    "B024",
    "An opposed pair of beveled hammers drives a growing load along a diagonal seam.",
    stroke=170,
    speed=2.2,
    gravity=405,
)
drive(
    "cam_drop",
    "Drop Stamp",
    "B025",
    "A cam slowly lifts a stamp then drops it against a lower anvil. Each strike can split the load.",
    stroke=165,
    speed=2.15,
    gravity=410,
)
drive(
    "feed_mill",
    "Gravity Feeder",
    "A026 · A027 · A117-1 · A118-1 · A119-1 · A120-1",
    "A hopper feeds a rotor or a twin plinko mill. Impacts multiply marbles until the drum bursts.",
    feeder_layout="Single",
    arms=4,
    bend=0.66,
    stroke=92,
    speed=2.7,
    gravity=460,
)
drive(
    "hopper_gears",
    "Gear Distributor",
    "A028",
    "Carried gears sweep beneath a feed chute. The carrier throws split marbles along two exit ramps.",
    arms=3,
    speed=1.65,
    gravity=380,
)
drive(
    "deflector",
    "Diamond Diverter",
    "A029",
    "A short spinning bat sends marbles against a triangular divider. Impacts split them into two return lanes.",
    stroke=63,
    speed=2.9,
    gravity=330,
)
drive(
    "binary_bat",
    "Polar Swing",
    "A030",
    "Two weighted ends throw marbles against four angled return bumpers. Contact splits feed the next swing.",
    stroke=121,
    speed=2.6,
    gravity=280,
)
drive(
    "bellows",
    "Bellows Press",
    "B026",
    "Linked walls squeeze a rectangular slot. Contact doubles ready marbles until the packed column vents through both ends.",
    stroke=155,
    speed=2.25,
    gravity=420,
)
drive(
    "chute_stamp",
    "Chute Splitter",
    "B027",
    "A plunger drives marbles through a neck onto a triangular splitter. The full tank drops its floor.",
    stroke=192,
    speed=2.12,
    gravity=410,
)
drive(
    "staged_jaws",
    "Cascade Pinch",
    "B028",
    "Staggered pairs of sliding jaws divide the falling stream at successive heights. A packed tower drains through its base.",
    arms=3,
    stroke=108,
    speed=1.9,
    gravity=475,
)
drive(
    "spine_press",
    "Double Corridor",
    "B029",
    "Two paddles close around a fixed spine. Marbles multiply on both sides and spill onto the floor when the tank opens.",
    stroke=165,
    speed=1.88,
    gravity=480,
)
drive(
    "orbit_well",
    "Orbital Sluice",
    "B030",
    "Opposite curved gates drive marbles around a gravity well. Contact splits feed the orbit until the rim bursts.",
    gap=92,
    pull=93,
    speed=2.36,
    gravity=0,
)
drive(
    "oval_cam",
    "Offset Ellipse",
    "A035",
    "An inclined oval spins about a fixed off-center bearing. Strikes clone marbles and the cam catches part of the load at rupture.",
    stroke=136,
    spread=0.62,
    speed=2.4,
)
drive(
    "aperture_swarm",
    "Aperture Swarm",
    "B031",
    "Every marble leaving the rotating opening falls to a catch tray and releases three more into the drum.",
    gap=52,
    speed=2.0,
    gravity=460,
    count=96,
)
drive(
    "vernier_lock",
    "Vernier Lock",
    "B032",
    "Thread opposing gaps in sequence. Only a double escape releases five new marbles.",
    gap=60,
    speed=2.1,
    gravity=485,
    count=95,
)
drive(
    "index_gate",
    "Index Gate",
    "B033",
    "The gate snaps one half-pitch then locks. Each outward crossing feeds three more marbles.",
    arms=3,
    gap=42,
    speed=1.6,
    gravity=460,
    count=96,
)
drive(
    "variable_gate",
    "Breathing Gate",
    "B034",
    "The rotating aperture widens and narrows. Wider escapes award larger groups of new marbles.",
    gap=76,
    speed=1.87,
    gravity=440,
    count=96,
)
drive(
    "laser_drum",
    "Laser Drum",
    "B035",
    "Passing through the rotating laser splits a charged marble in two. Rim pegs redirect the survivors.",
    arms=6,
    speed=2.35,
    gravity=410,
    count=91,
)
drive(
    "polygon_lock",
    "Hex Lock",
    "A037",
    "Outer strikes seed a counter-rotating core inside a segmented polygon. Both lanes multiply marbles.",
    arms=6,
    gap=62,
    speed=1.62,
)
drive(
    "sickle",
    "Crescent Sweeper",
    "A038",
    "A single long hook and a stubby counterweight fling new marbles into the outer lane.",
    bend=1.15,
    speed=2.1,
)
drive(
    "petal_drive",
    "Lobed Rotor",
    "A039",
    "Thick rounded paddles pinch and split marbles in the valleys around a central hub.",
    arms=6,
    stroke=178,
    speed=1.48,
)
drive(
    "four_bar",
    "Rocker Link",
    "A040",
    "A short crank pulls a coupler past a grounded rocker. The tip swings through the load and splits marbles on impact.",
    stroke=170,
    speed=3.0,
    gravity=425,
)
add(
    "bolt_break",
    "Full Charge",
    "Demolition",
    "A036-2 · A036-3",
    "Knock out a lightning bolt, one tile at a time. A released ball joins each attack up to capacity.",
    tiles=15,
    count=100,
    speed=2,
    radius=7,
)
add(
    "star_break",
    "Nova Break",
    "Demolition",
    "A039-2 · A039-3",
    "Break a pointed star from below. Each cleared brick adds a marble up to capacity. The last hit drops the floor.",
    tiles=15,
    count=100,
    speed=2,
    radius=7,
)
add(
    "tile_rivals",
    "Claim the Ring",
    "Demolition",
    "A038-2 · A038-3 · B073-1 · B073-2 · A113-2",
    "Two teams fight over a ring or wall of bricks. Each claim adds a teammate up to capacity. Highest score wins.",
    claim_shape="Ring",
    tiles=14,
    count=100,
    speed=2,
    radius=7,
)
add(
    "star_catch",
    "Star Catch",
    "Focus",
    "A040-2 · A040-3",
    "Catch falling stars with a paddle or launch one from a rainbow net.",
    star_bounce=False,
    count=16,
    radius=12,
    stroke=110,
    speed=2.25,
    gravity=630,
)
drive(
    "apex_spring",
    "Apex Geyser",
    "B036",
    "A spring cup fires the center column into a roof opening. Each escape adds eight.",
    stroke=130,
    gap=48,
    gravity=620,
    speed=2.5,
    count=93,
)
drive(
    "tiered_drum",
    "Triple Transfer",
    "B037",
    "Three geared rings pay one, two and five marbles for outward crossings. Escapees drop into a tray.",
    speed=1.4,
    gap=67,
    count=97,
    gravity=420,
)
drive(
    "spiral_drum",
    "Spiral Spill",
    "B038",
    "Broken spiral channels turn inside a slotted shell. Each rim escape releases three new marbles.",
    arms=6,
    gap=37,
    speed=1.6,
    count=95,
    gravity=480,
)
drive(
    "rocker_drum",
    "Rocking Ports",
    "B039",
    "Two discharge ports rock back and forth on a cradle. Each outlet adds three and tracks its own score.",
    gap=37,
    speed=2.2,
    gravity=590,
    count=95,
)
drive(
    "trapdoor_drum",
    "Trapdoor Rotor",
    "B040",
    "Hinged doors open below the axle. Each escaping marble adds six inside the drum.",
    arms=4,
    gap=42,
    speed=1.45,
    gravity=560,
    count=95,
)

drive(
    "twin_cams",
    "Cam Twins",
    "A041 · A043",
    "Opposed lobed cams squeeze marbles through a moving nip. Adjust the lobe count and throw.",
    arms=3,
    stroke=146,
    speed=2.2,
)
drive(
    "tri_rotor",
    "Triple Mixer",
    "A042",
    "Three fixed spindles sweep the load. The upper spindle runs against the lower pair.",
    arms=3,
    stroke=105,
    speed=2.15,
)
drive(
    "square_spiral",
    "Spiral Cushion",
    "A044",
    "Curled vanes multiply marbles against a flexing rounded square. The vanes survive the release.",
    arms=4,
    stroke=143,
    bend=0.43,
)
drive(
    "clover_cam",
    "Clover Press",
    "A045-3",
    "A solid lobed cam sweeps the outer lane of a flexing square.",
    arms=4,
    stroke=173,
    speed=1.6,
)
add(
    "ring_points",
    "Gold Ring Rally",
    "Competition",
    "A042-2 · A042-3 · B072-1 · B072-2",
    "Race through shared spinning gaps. The first marble through claims the ring. Bonus mode doubles every third ring.",
    ring_value="Bonus",
    gold_duel=False,
    last_ring=False,
    first_to=0,
    ring_gaps=1,
    count=3,
    rings=9,
    radius=13,
    gap=73,
    speed=1.5,
    gravity=260,
)
add(
    "ice_skull",
    "Frost Fracture",
    "Demolition",
    "A043-2 · A043-3",
    "Crack each ice tile twice. Every shattered tile releases a marble up to capacity. Clear the skull to drop the floor.",
    tiles=15,
    count=100,
    speed=2,
    radius=7,
)
add(
    "orb_spiral",
    "Spiral Break",
    "Demolition",
    "A044-2 · A044-3",
    "Free the beads of one continuous rainbow spiral from its center. Freed beads join the attack up to capacity.",
    rings=3,
    count=100,
    speed=2,
    radius=7,
)
add(
    "cherry_fuse",
    "Tile Fuse",
    "Demolition",
    "A045-1 · A045-2 · A059-1 · A059-2 · A073-1 · A073-2 · A087-1 · A087-2",
    "Follow the white spark through the fruit, crown, crystal bloom or moon and star. Each burning tile lights its neighbors and drops a bead.",
    fuse_shape="Cherry",
    tiles=19,
    count=100,
    speed=1.8,
    radius=8,
)
add(
    "solar_shield",
    "Solar Flare",
    "Demolition",
    "A045-4 · A045-5 · B076-1 · B076-2",
    "Break through the bead shields from outside. A direct strike on the sun blasts away every remaining shield.",
    rings=4,
    count=100,
    speed=2,
    radius=7,
)
drive(
    "grade_drum",
    "Grading Drum",
    "B041",
    "Four grades pass only through matching slots. Each escape delivers three marbles.",
    gap=30,
    speed=1.55,
    count=95,
    gravity=510,
)
add(
    "ferris_lift",
    "Ferris Foundry",
    "Machines",
    "B042",
    "Upright cups scoop marbles at the foot of the wheel. Each spill at the top makes three more until the wheel overloads.",
    arms=8,
    count=82,
    speed=2.12,
    gravity=640,
    radius=10,
)
drive(
    "gyro_nodes",
    "Gyro Cascade",
    "B043",
    "Counter-rotating inner and outer ports line up. Each alignment with a loaded inner race sends five new marbles out along the spokes.",
    arms=4,
    gap=36,
    speed=1.55,
    count=95,
    gravity=390,
)
drive(
    "flipper_drum",
    "Pinball Drum",
    "B044",
    "Twin flippers kick the lower pool toward two moving exits. Each exit releases two new marbles and earns 2,000 points.",
    gap=39,
    speed=2.1,
    count=95,
    gravity=560,
)
drive(
    "chute_drum",
    "Spiral Jackpot",
    "B045",
    "A rotating outlet feeds a descending spiral. Hoops replenish the drum. Each finished descent earns 1,500 points, even after rupture.",
    gap=60,
    speed=2.05,
    count=95,
    gravity=530,
)

drive(
    "curl_iris",
    "Folding Iris",
    "A046-3",
    "Curved leaves turn on moving pivots. The pocket pinches the center load and lets marbles spill into the outer lane.",
    arms=6,
    stroke=189,
    speed=1.81,
    bend=0.77,
    gravity=75,
    count=92,
)
add(
    "cam_door",
    "Cam Discharge",
    "Machines",
    "B046",
    "A cam opens one fixed outlet. Each escape earns 300 points and adds three marbles. The first load beyond capacity ruptures the drum.",
    count=96,
    speed=2.65,
    gravity=640,
    gap=65,
    radius=11,
)

add(
    "fork_tree",
    "Fork Lightning",
    "Machines",
    "A047-1 · A047-2 · A061-1 · A061-2 · A075-1 · A075-2 · A089-1 · A089-2",
    "Each fork turns one light into two. Follow the branches until every terminal lights up.",
    count=64,
    radius=7,
    speed=1.5,
    spread=0.82,
)
drive(
    "hub_sweep",
    "Spoke Carousel",
    "A047-3",
    "Long rotating spokes carry marbles around a broad solid hub. Tip gaps let neighboring pockets exchange marbles.",
    arms=6,
    stroke=156,
    speed=1.95,
    gravity=95,
)
add(
    "melon_break",
    "Melon Smash",
    "Demolition",
    "A048-1 · A048-2",
    "Crack the rind to expose the seeds. Each broken tile becomes a marble of its own color up to capacity.",
    tiles=15,
    count=100,
    speed=1.85,
    radius=8,
)
drive(
    "slot_star",
    "Slotted Star",
    "A048-3",
    "Deep slots between tapered vanes sling marbles into the corners of a breathing square.",
    arms=4,
    stroke=178,
    speed=1.59,
    gravity=90,
)
add(
    "ring_duel",
    "Split Seconds",
    "Race",
    "A049-1 · A049-2 · A063-1 · A063-2 · A077-1 · A077-2 · B077-1 · B077-2 · A091",
    "Two teams race through separate stacks of rotating gates. Every outward passage breaks one layer. First out wins.",
    duel_layout="Diagonal",
    count=2,
    rings=6,
    speed=1.78,
    gap=68,
    radius=9,
)
drive(
    "gear_cluster",
    "Triple Gearbox",
    "A049-3",
    "Three fixed toothed gears shear the growing load between opposing teeth and throw it into the corners.",
    arms=8,
    stroke=99,
    speed=1.73,
    gravity=160,
)
add(
    "star_maze",
    "Star Labyrinth",
    "Race",
    "A050-1 · A050-2 · A064-1 · A064-2 · A078-1 · A078-2 · A092",
    "Rival marbles trace open corridors from opposite corners of a new maze. First to the center star wins.",
    count=2,
    tiles=11,
    speed=1.55,
    radius=12,
)
add(
    "hydro_loop",
    "Turbine Feedback",
    "Machines",
    "B047",
    "Buoyancy feeds a curved turbine. Each marble through the upper outlet takes a return pipe and adds four to the bed. Overspeed ruptures the casing.",
    arms=6,
    count=96,
    speed=1.63,
    gravity=550,
    radius=12,
)
drive(
    "pole_motor",
    "Polarity Overload",
    "B048",
    "Opposite colored poles pull their own charge and repel the other. A strike on the rotating magnet splits a marble.",
    arms=8,
    stroke=193,
    pull=75,
    speed=1.7,
    gravity=320,
)
drive(
    "wobble_piston",
    "Wobble Churn",
    "B049",
    "A wandering piston stirs marbles toward moving splitter arcs. A charged marble doubles when it hits a lit arc.",
    arms=8,
    stroke=179,
    gap=52,
    speed=1.81,
    gravity=295,
)
drive(
    "portal_iris",
    "Pulse Portals",
    "B050",
    "A pulsing segmented ring separates two lanes. Crossing a lit portal in either direction splits a charged marble.",
    arms=4,
    stroke=165,
    gap=50,
    speed=1.8,
    gravity=320,
)

add(
    "bass_drop",
    "Bass Drop",
    "Sound",
    "A051-1 · A051-2 · A065-1 · A065-2 · A079-1 · A079-2 · A093",
    "Land on each descending platform or moon to complete the run.",
    step_path="Alternating",
    rounds=13,
    speed=1.4,
    spread=0.76,
    radius=14,
)
drive(
    "orbit_cross",
    "Crank Carousel",
    "A051-3 · A066-3",
    "A crank carries a small rotor around the drum. The rotor spins against the crank and divides passing marbles.",
    crank_style="Straight",
    arms=4,
    stroke=126,
    speed=1.68,
    gravity=210,
)
add(
    "paint_flood",
    "Paint Flood",
    "Competition",
    "A052-1 · A052-2 · A066-1 · A066-2 · A080-1 · A080-2 · A094",
    "Bounce through a blank grid. Brushes claim neutral tiles and steal rival squares. Most tiles at the buzzer wins.",
    paint_mode="Duel",
    count=2,
    tiles=15,
    speed=1.28,
    radius=13,
)
drive(
    "flex_bar",
    "Flex Shaft",
    "A052-3",
    "A chain of pivoting links flexes as it sweeps the drum. Strikes on either half multiply the load.",
    arms=4,
    bend=0.65,
    speed=1.85,
    gravity=120,
)
drive(
    "anvil_rocker",
    "Tumble Anvils",
    "B051",
    "A rocking beam tosses marbles between paired side anvils. Lit tips and side arcs split marbles.",
    gap=75,
    stroke=180,
    speed=1.83,
    gravity=245,
)
drive(
    "chroma_shift",
    "Prism Sorter",
    "B052",
    "Four rotating paddles recolor marbles on contact. Matching a rim sector splits a marble. Mismatches rebound.",
    stroke=191,
    speed=1.69,
    gravity=170,
    count=88,
)

add(
    "silk_loop",
    "Silk Circuit",
    "Patterns",
    "A053-1 · A053-2 · A067-1 · A067-2 · A081-1 · A081-2 · A095",
    "A shuttle skips a seeded number of pins per chord. Visit every pin once before locking the loop.",
    pin_shape="Circle",
    count=90,
    radius=11,
    spread=0.75,
)
drive(
    "piston_cross",
    "Sliding Cross",
    "A053-3",
    "Each sliding hammer extends at a different phase. A hit on the moving rods or heads divides a marble.",
    arms=4,
    stroke=170,
    speed=1.64,
    gravity=140,
)
add(
    "sun_reel",
    "Solar Retriever",
    "Arcade",
    "A054-1 · A054-2 · A068-1 · A068-2 · A082-1 · A082-2 · A096",
    "Lock onto each target, intercept it and reel it into the sun. Each return adds a bead to the inner necklace.",
    target_shape="Star",
    count=12,
    speed=1.3,
    radius=11,
)
add(
    "screw_return",
    "Screw Cascade",
    "Machines",
    "A054-3",
    "An auger lifts the load into a four-way distributor. Each top strike adds marbles to the two return chutes. Fill both sides to rupture the cabinet.",
    count=96,
    speed=1.65,
    arms=4,
    radius=10,
)
add(
    "merge_grid",
    "Merge Mountain",
    "Arcade",
    "A055-1 · A055-2 · A069-1 · A069-2 · A083-1 · A083-2 · A097",
    "Start with the largest power of two that fits the body budget. Equal neighbors fold together along a seeded sequence of axes until one number remains.",
    merge_shape="Grid",
    count=32,
    spread=0.82,
)
drive(
    "sector_trap",
    "Scissor Sectors",
    "A055-3",
    "Two independent fans swing about one pivot. Their closing edges trap and split the load.",
    stroke=196,
    gap=46,
    speed=1.73,
    gravity=260,
)
add(
    "spiral_resonator",
    "Spiral Resonator",
    "Particles",
    "B053",
    "Every charged crossing of a spiral arm creates a new star. Fill the disk to trigger a collapse into a singularity.",
    count=96,
    arms=3,
    bend=1.24,
    speed=1.62,
    radius=8,
)
add(
    "binary_resonator",
    "Binary Resonator",
    "Particles",
    "B054",
    "Stars split as they cross a resonance ring between two orbiting suns. At capacity the suns collide and draw the swarm inward.",
    count=96,
    stroke=150,
    speed=1.8,
    radius=9,
)
add(
    "cone_fountain",
    "Funnel Eruption",
    "Machines",
    "B055",
    "An impeller sprays marbles up a cone. Cone strikes divide them and the jets rain into side basins. A full reservoir triggers one final eruption.",
    count=96,
    arms=7,
    speed=3.7,
    radius=11,
    gravity=580,
)

add(
    "shear_tower",
    "Overhang Tower",
    "Arcade",
    "A056-1 · A056-2 · A070-1 · A070-2 · A084-1 · A084-2 · A098",
    "Slide floors in from alternating sides. Only the supported overlap survives. Build every floor before running out of width.",
    rounds=14,
    spread=0.85,
)
drive(
    "crown_rotors",
    "Crown Mill",
    "A056-3",
    "Three-pronged rotors spin against a toothed hub. Impacts multiply the load.",
    arms=4,
    stroke=185,
    speed=2.56,
    gravity=330,
)
drive(
    "bumper_capsule",
    "Pinball Fever",
    "B056-1 · B056-2",
    "Hit a moving bumper or the center post to make a twin. The capsule breaks open and the marbles rain down.",
    arms=4,
    stroke=170,
    speed=1.3,
    gravity=240,
)
drive(
    "spring_jaws",
    "Spring Jaw Gate",
    "B056-3",
    "Spring tension drives a pair of curved jaws. Jaw and rim impacts make twins as the outer lane fills.",
    gap=76,
    stroke=134,
    speed=2.6,
    gravity=345,
)
add(
    "cup_vote",
    "Lucky Seven",
    "Competition",
    "A057-1 · A057-2 · A071-1 · A071-2 · A085-1 · A085-2 · A099",
    "Marbles drop through staggered pegs with adjustable sideways sway. Predict which cup catches the most. Equal leaders share the result.",
    count=7,
    arms=7,
    rows=9,
    peg_sway=0,
    radius=9,
    gravity=580,
    bounce=0.79,
)
drive(
    "wave_rollers",
    "Ripple Rollers",
    "A057-3",
    "Rollers pinch marbles against the rim. The three-lobed divider recedes as the load grows and opens the inner lane.",
    arms=3,
    stroke=205,
    speed=2.53,
    gravity=240,
)
drive(
    "blade_bloom",
    "Spiral Bloom",
    "B057-1 · B057-2 · B060-1 · B060-2",
    "Each curved blade grows its own color. Set curvature to zero for straight paddles that preserve each family color.",
    paddle="Original",
    paddle_color="Palette",
    arms=3,
    bend=1.32,
    speed=2.52,
    gravity=240,
)
drive(
    "snail_sluice",
    "Snail Sluice",
    "B057-3",
    "Two spiral pockets guide marbles through hinged gates. Gate and rim contacts divide the stream.",
    stroke=158,
    bend=1.2,
    speed=2.5,
    gravity=320,
)

add(
    "orbit_harvest",
    "Saturn Shuffle",
    "Arcade",
    "A058-1 · A058-2 · A072-1 · A072-2 · A086-1 · A086-2",
    "Sweep ellipses, follow ripples or crisscross each orbit from the center out. Scatter the coil after the last pickup.",
    orbit_shape="Ellipse",
    count=82,
    rings=4,
    spread=0.82,
    radius=10,
)
drive(
    "twin_satellites",
    "Twin Satellites",
    "A058-3",
    "A carrier orbits two three-arm rotors. The shafts counter-rotate around their own pins and split marbles on contact.",
    arms=3,
    stroke=174,
    speed=2.5,
    gravity=230,
)
drive(
    "flip_capsule",
    "Gravity Flip",
    "B058-1 · B058-2",
    "Gravity reverses between two lit ends. Only hits on a lit end create a twin.",
    gravity=675,
    speed=1.2,
    gap=82,
    bounce=0.84,
)
add(
    "pressure_column",
    "Pressure Column",
    "Machines",
    "B058-3 · B058-4",
    "A central jet drives marbles into a pressure plate. Strikes split the load. Open the dome at half capacity and vent the column when full.",
    count=100,
    speed=1.5,
    gravity=510,
    radius=12,
)
drive(
    "air_curtain",
    "Air Curtain",
    "B058-5",
    "A tilted air stream passes between two hinged guides. Crossing the throat splits a charged marble.",
    stroke=154,
    speed=2.54,
    gravity=330,
    gap=90,
)
drive(
    "spoke_maze",
    "Spoke Maze",
    "A059-3",
    "A rotating wheel sweeps marbles into three rows of offset baffles. Only spoke strikes multiply the load.",
    arms=6,
    stroke=196,
    speed=2.6,
    gravity=235,
)
drive(
    "rotor_duel",
    "Fire vs Ice",
    "B059-1 · B059-2",
    "Which rotor makes more twins? Each strike that produces a child scores one point for its rotor.",
    stroke=134,
    speed=2.6,
    gravity=430,
)
add(
    "drain_drum",
    "Centrifugal Drain",
    "Machines",
    "B059-3",
    "Two rotating mouths load the outer track. At capacity the hatch falls away and the drum drains into a chute.",
    count=100,
    speed=2.45,
    gap=60,
    radius=11,
)
drive(
    "cam_follower",
    "Rhythm Striker",
    "A060-3",
    "A lobed cam raises a pivoting striker above the return shelf. The striker and lower rotor multiply the load.",
    arms=3,
    stroke=146,
    speed=2.65,
    gravity=460,
)
add(
    "focal_relay",
    "Focal Relay",
    "Machines",
    "B061-1 · B061-2 · B061-3 · B062-1 · B062-2 · B062-3",
    "A reflection through the lower focus creates a twin. Keep the ellipse fixed or spin it. Catch the shower or send the transits into space.",
    count=96,
    speed=1.5,
    spread=0.67,
    radius=9,
    spin=0.0,
    focus_mode="Cascade",
    transit_goal=97,
)
add(
    "gravity_reactor",
    "Gravity Reactor",
    "Fields",
    "A061-3 · A062-3",
    "Sweeping arms pull marbles into a well. Each capture feeds two back through the hatch. Add a second orbiting well for a slingshot.",
    count=200,
    arms=4,
    speed=2.1,
    pull=80,
    radius=7,
    wells=1,
)
add(
    "infinity_break",
    "Infinity Break",
    "Machines",
    "A062-1 · A062-2",
    "Every broken tile joins the attack until the marble limit. Clear both loops to drop the floor.",
    count=138,
    speed=2.1,
    radius=8,
    tiles=17,
)
drive(
    "square_orbit",
    "Orbital Square",
    "A063-3",
    "Four linked hubs orbit together. Bent blades spin on the corners and split marbles while the connecting rods only deflect them.",
    arms=2,
    stroke=109,
    speed=2.55,
    gravity=255,
    count=88,
)
add(
    "prism_rain",
    "Prism Rain",
    "Machines",
    "B063-1 · B063-2 · B063-3",
    "The parabolic bowl sends marbles back to a prism ceiling. Hits create twins. Pack the rim for a shower or keep counting strikes to open the roof.",
    count=96,
    speed=1.5,
    radius=9,
    prism_exit="Roof",
    strike_goal=124,
)
add(
    "hourglass_split",
    "Hyperbolic Hourglass",
    "Machines",
    "B064-1 · B064-2",
    "Curved wall impacts create twins. Fill the hourglass to open the floor and watch the marbles funnel through its waist.",
    count=128,
    speed=1.6,
    radius=9,
    gap=82,
)
drive(
    "split_vanes",
    "Interleaved Mill",
    "A065-3",
    "Long curved blades and shorter fins alternate around one hub. Both lengths split marbles on contact.",
    arms=4,
    stroke=190,
    bend=0.78,
    speed=2.6,
    gravity=280,
)
add(
    "caustic_bloom",
    "Caustic Bloom",
    "Fields",
    "B065-1 · B065-2",
    "Marbles launch from a cusp and arc to the cardioid wall. Each wall strike releases a twin until the shell opens into a fountain.",
    count=239,
    speed=1.55,
    radius=9,
    bend=0.7,
)
add(
    "cusp_triplets",
    "Twin Cusp",
    "Machines",
    "B066-1 · B066-2",
    "Hit either side tip to turn one marble into three. Fill both lobes to trigger the final shower.",
    count=432,
    speed=1.45,
    radius=10,
    gap=68,
)
drive(
    "tier_rotor",
    "Triple Rotor",
    "A067-3",
    "Two starters meet three independently spinning tiers of blades. Opposing rotation carries children from the inner cross to the bent outer paddles.",
    arms=6,
    speed=1.8,
    bend=0.44,
)
drive(
    "tripod",
    "Orbiting Elbows",
    "A068-3",
    "A three-spoke carrier sweeps hinged elbows through the drum. Only the elbows split the marbles.",
    arms=3,
    stroke=122,
    bend=0.95,
    speed=2.2,
)
add(
    "stadium_split",
    "Stadium Cascade",
    "Machines",
    "B067-3",
    "Every return to a rounded cap or straight rail adds a marble. Watch the chamber fill from the rim.",
    count=405,
    radius=10,
    speed=1.5,
    stroke=172,
)
add(
    "focus_gates",
    "Four Focus Gates",
    "Fields",
    "B068-3",
    "Four diagonal portals connect the lobes of two overlapping ellipses. Each crossing adds one marble in the portal color.",
    count=405,
    radius=10,
    speed=1.5,
    gap=84,
)
add(
    "boost_race",
    "Slipstream Run",
    "Competition",
    "B068-1 · B068-2",
    "Race through staggered bumpers. Gold chevrons kick racers sideways. The camera follows the leader to the finish stripe.",
    count=4,
    rows=10,
    speed=1.5,
    radius=13,
    gravity=420,
)
add(
    "square_escape",
    "Escape Multiplier",
    "Machines",
    "A241–250",
    "Each ball through a floor opening drops in a new group. Fill the box to burst it.",
    goal="Finish",
    drain_layout="Sliding door",
    drain_count=0,
    gate_count=3,
    peg_radius=52,
    arms=4,
    pin_distance=150,
    arena_turn=0,
    escape_yield=3,
    count=280,
    starters=1,
    speed=1.4,
    radius=7,
    gap=64,
)
drive(
    "field_rotor",
    "Field Rotor",
    "A069-3 · A070-3 · A071-3 · A072-3 · A073-3 · A075-3 · A076-3 · A077-3 · A078-3 · A079-3 · A080-3 · A081-3 · A082-3 · A083-3 · A084-3 · A085-3 · A086-3 · A087-3 · A088-3 · A089-3 · A090-3 · A091-3 · A092-3 · A093-3 · A094-3 · A095-3 · A096-3 · A097-3 · A098-3 · A099-3 · A100-3 · A101-1 · A102-1 · A103-1 · A104-1 · A105-1",
    "A bent rotor splits marbles in a selectable force field. Watch the flow change as the chamber fills.",
    wake_style="Classic",
    split_speed=300,
    field_mode="Dipole",
    rotor_pins="None",
    mass_gravity=False,
    reversible_pairs=False,
    pair_style="Classic",
    layered_shells=False,
    growing_hub=False,
    arena_sides=0,
    ring_gaps=2,
    gate_count=4,
    bowl_pins=4,
    pin_distance=0,
    bead_clusters=False,
    starters=1,
    retain_rotor=False,
    paddle="Original",
    paddle_color="Palette",
    arms=4,
    speed=2.3,
    gravity=470,
    bend=0.8,
    pull=78,
)
add(
    "corner_twins",
    "Diamond Cascade",
    "Machines",
    "B069-3",
    "Only strikes near a lit corner create twins. The diamond fills and opens into a shower.",
    count=364,
    radius=8,
    speed=1.5,
    gap=72,
)
add(
    "ripple_gates",
    "Ripple Gates",
    "Fields",
    "B070-3",
    "Marbles split when they pass a side gate between oval tracks. Each new marble takes the color of the track it enters.",
    count=680,
    speed=1.5,
    radius=9,
    oval_layers=3,
    gap=54,
)

drive(
    "eight_swarm",
    "Figure Eight Swarm",
    "A074-3",
    "Three spinning paddles chase each other along a figure eight. Each charged impact splits a marble.",
    arms=3,
    stroke=134,
    speed=2.2,
    gravity=395,
)
add(
    "gate_drop",
    "Gate Drop",
    "Courses",
    "B074-1 · B074-2 · B079-1 · B079-2",
    "Follow one marble through the gates or race two marbles in independent lanes. Only a clear passage counts.",
    count=1,
    rows=12,
    speed=1.7,
    gap=112,
    gravity=620,
    radius=14,
)

add(
    "slit_focus",
    "Chasing the Light",
    "Optics",
    "B081-1 · B081-2",
    "Test one ray and a fan against a fixed slit. Sweep the slit in sync with a growing fan to focus every reflection.",
    count=211,
    slit_width=7,
    spread=0.83,
)

add(
    "mirror_home",
    "Mirror Homecoming",
    "Optics",
    "B082-1 · B082-2 · B089-1 · B089-2",
    "Return each pulse to its starting focus. Choose one mirror or relay the light through every leaf before counting a lap.",
    mirror_layout="Single",
    count=281,
    spread=0.91,
    spin=0.76,
)

add(
    "meeting_waves",
    "Where Waves Meet",
    "Optics",
    "B083-1 · B083-2 · B083-3 (partial)",
    "Launch paired light pulses from opposing parabolic reflectors. Each matched pair leaves a point where the two waves cross.",
    count=184,
    spread=0.97,
    focal_length=46,
)

add(
    "rainbow_store",
    "Rainbow Reservoir",
    "Optics",
    "B084-1 · B084-2",
    "Gather a fan of reflected rays at the lower focus. Return the colors up the axis in sequence and empty the reservoir.",
    count=144,
    spread=0.91,
    speed=1.2,
)

add(
    "confocal_duet",
    "Confocal Duet",
    "Optics",
    "B085-1 · B085-2 · B085-3",
    "Two colors bounce off different elliptical mirrors. The longer path needs a faster pulse to land both colors at the shared focus together.",
    count=160,
    spread=0.92,
    path_ratio=1.24,
    pink_speed=1.0,
)

add(
    "flat_focus",
    "Mirror Focus",
    "Optics",
    "B086-1 · B086-2 · B088-1 · B088-2",
    "Focus a fan using flat mirror segments or correct bent paths after reflection from an ellipse.",
    mirror_mode="Flat",
    count=322,
    spread=0.87,
)

add(
    "quartets",
    "Golden Quartets",
    "Optics",
    "B087-1 · B087-2",
    "Launch four perpendicular rays at a time. Count a quartet only when all four reflections reach the gold focus together.",
    count=180,
    spread=0.95,
)

add(
    "strands",
    "Two Strands",
    "Harmonics",
    "A101-2 · A101-3 · A101-6",
    "Follow a slow gold pearl or watch oscillating pairs align at the center.",
    slow_pearl=False,
    single_rail=False,
    square_tracks=False,
    odd_even=False,
    vertical_rain=False,
    fold=False,
    radial_clock=False,
    petals=0,
    ribbon_loop=False,
    rounds=4,
    count=34,
    speed=1.4,
    spread=0.94,
    radius=13,
)
add(
    "cloud_fish",
    "Cloud Escape",
    "Scenes",
    "A102-4 · A102-5 · A102-7",
    "Follow a jumping fish or a spinning sock as it escapes its enclosure.",
    sock_escape=False,
    count=1,
    speed=1.4,
    spread=0.7,
)
add(
    "plus_arena",
    "No Room Left",
    "Machines",
    "A103-2 · A103-3 · A103-6",
    "Strike moving plus signs to add one marble per hit. Fill the arena to break the shell.",
    mirror_targets=False,
    paired_targets=False,
    pulse_targets=False,
    cluster_targets=False,
    shuttle_targets=False,
    pulse_spin=False,
    wave_targets=False,
    line_targets=False,
    nested_targets=False,
    twin_orbits=False,
    starters=3,
    center_target=False,
    count=220,
    radius=14,
    arms=3,
    speed=1.4,
)
add(
    "train",
    "Rising Bridge",
    "Scenes",
    "A106-4 · A106-5 · A106-7",
    "The bridge rises section by section ahead of the locomotive. Watch the rear car clear the river.",
    tunnels=False,
    count=3,
    rows=7,
    speed=1.2,
)
add(
    "repair",
    "Missing Tooth",
    "Machines",
    "A109-4 · A109-5 · A109-7",
    "A loose tooth circles the turning gear and locks into the moving gap.",
    repair_shape="Gear",
    tiles=14,
    speed=1.2,
)
add(
    "hatch",
    "The Egg Has Plans",
    "Scenes",
    "A110-4 · A110-5 · A110-7",
    "An egg rocks and cracks before a winged hatchling lifts the cap away.",
    count=10,
    speed=1.2,
)
add(
    "glider",
    "Paper Glider",
    "Scenes",
    "A112-4 · A112-5 · A112-7",
    "A folded plane dives toward the mountain peaks, banks and climbs back to the clouds.",
    count=1,
    speed=1.2,
    spread=0.9,
    paper_folds=False,
)
add(
    "boot_garden",
    "Seed Garden",
    "Scenes",
    "A114-4 · A114-5 · A114-7",
    "Grow a flower in a rain boot or follow a drifting seed until it sprouts.",
    drifting_seed=False,
    sunlight=False,
    spread=0.8,
    count=1,
    tiles=12,
    speed=1.0,
)
add(
    "citrus",
    "One Clean Peel",
    "Scenes",
    "A115-4 · A115-5 · A115-7",
    "Watch a single ribbon unwind around a citrus wheel and settle beneath its wedges.",
    count=1,
    tiles=10,
    rounds=5,
    speed=1.0,
)
add(
    "bottle_flip",
    "Bottle Flip",
    "Scenes",
    "A116-4 · A116-5 · A116-7",
    "A bottle spins through the air and rocks on landing before settling on the platform.",
    pancake=False,
    count=1,
    rounds=1,
    gravity=540,
    speed=1.0,
)
add(
    "sand_name",
    "The Tide Took My Name",
    "Scenes",
    "A117-4 · A117-5 · A117-7",
    "Foam sweeps over a word in the sand. The tide retreats to reveal just the starfish.",
    inscription="",
    count=6,
    speed=1.0,
)
add(
    "midnight_snack",
    "Midnight Snack",
    "Scenes",
    "A120-4 · A120-5 · A120-7",
    "A sleeping crescent floats above the stars while a cookie vanishes bite by bite.",
    count=15,
    rounds=4,
)
add(
    "tower_lights",
    "Light Sequences",
    "Scenes",
    "A121 studio · A133 studio · A141 studio",
    "Reveal a window symbol, light a midnight countdown or switch on a neon shop sign in stages.",
    light_scene="Windows",
    rounds=10,
    radius=12,
    arms=3,
    inscription="NOODLES",
    tower_symbol="Heart",
    count=11,
    tiles=15,
    speed=1.0,
)
add(
    "gift_swing",
    "Cut the Right Rope",
    "Scenes",
    "A122-4 · A122-5 · A122-7",
    "One rope snaps. The gift swings on the other and releases above a basket.",
    gravity=540,
    speed=1.0,
)
add(
    "frog_catch",
    "One Very Long Tongue",
    "Scenes",
    "A124-4 · A124-5 · A124-7",
    "A frog tracks a fly and catches it with a snapping tongue.",
    rounds=1,
    speed=1.0,
    spread=0.85,
)
add(
    "ice_stack",
    "One More Scoop",
    "Scenes",
    "A126-4 · A126-5 · A126-7",
    "Catch falling scoops on a striped cone and balance the stack.",
    count=8,
    speed=1.0,
    gravity=540,
)
add(
    "lava_climb",
    "Beat the Rising Lava",
    "Scenes",
    "A128-4 · A128-5 · A128-7",
    "Jump between platforms as the lava rises. Reach the green summit.",
    ink_race=False,
    count=10,
    gravity=540,
    speed=1.0,
)
add(
    "untie_knot",
    "The Knot Comes Undone",
    "Geometry",
    "A129-4 · A129-5 · A129-7",
    "A rainbow chain unwinds from a trefoil into a straight line.",
    count=144,
    radius=12,
    speed=1.0,
)
add(
    "vinyl_weather",
    "Vinyl Weather",
    "Scenes",
    "A130-4 · A130-5 · A130-7",
    "A storm cloud spills rain over a spinning record beneath a fixed needle.",
    count=60,
    speed=1.0,
    rounds=2,
)
add(
    "magnet_lift",
    "Can the Magnet Lift It?",
    "Scenes",
    "A132-4 · A132-5 · A132-7",
    "A rising horseshoe magnet pulls two chains clear of the platform.",
    count=16,
    gravity=540,
    speed=1.0,
)


add(
    "kite_rescue",
    "Rescue the Kite",
    "Scenes",
    "A135-4 · A135-5 · A135-7",
    "Wind builds tension in a snagged kite until it frees itself, trailing leaves and rising over the hills.",
    count=32,
    pull=75,
    speed=1.4,
    radius=13,
)

add(
    "elevator_guess",
    "Which Elevator Opens?",
    "Puzzles",
    "A136-4 · A136-5 · A136-7",
    "Compare independently paced elevator countdowns. Only the first to zero opens and reveals its rider.",
    arms=3,
    rounds=12,
    speed=1.0,
    count=3,
    radius=13,
)

add(
    "tea_whale",
    "A Whale in the Tea",
    "Scenes",
    "A138-4 · A138-5 · A138-7",
    "Tea changes into a blue pond. A tiny whale breaches, sprays water and splashes back inside.",
    count=24,
    speed=1.0,
    radius=12,
    spread=0.8,
)

add(
    "arch_builder",
    "Build an Arch Without Glue",
    "Scenes",
    "A139-4 · A139-5 · A139-7",
    "Wedge stones land alternately on a curved support. Insert the keystone and lower the support to show the completed arch.",
    arms=10,
    count=11,
    speed=1.0,
    radius=12,
    rows=5,
)

add(
    "shadow_dance",
    "Can the Shadow Keep Up?",
    "Scenes",
    "A140-4 · A140-5 · A140-7",
    "Compare a delayed shadow with its dancer or a marble with a reflection that moves ahead.",
    future_mirror=False,
    count=2,
    rounds=4,
    speed=1.0,
    spread=0.45,
    radius=12,
)

add(
    "melting_clock",
    "Melting Clock",
    "Scenes",
    "A145-4 · A145-5 · A145-7",
    "A ticking dial gradually stretches over a shelf edge, carrying the numbers with it.",
    count=12,
    speed=1.0,
    spread=0.8,
    pull=75,
)

add(
    "conveyor_pick",
    "Selective Grab",
    "Scenes",
    "A158-4 · A158-5 · A158-7",
    "Follow a target through a moving stream of parcels. The claw must close before lifting.",
    count=8,
    speed=1.4,
    spread=0.7,
    radius=12,
)

add(
    "edge_rescue",
    "Edge Rescue",
    "Scenes",
    "A166-4 · A166-5 · A166-7",
    "A paw pushes a mug across the table. Reach and speed decide whether it can catch it.",
    count=1,
    speed=1.0,
    spread=0.9,
    gravity=540,
)

add(
    "signal_lock",
    "Tune the Signal",
    "Reveal",
    "A167-4 · A167-5 · A167-7",
    "A drifting receiver locks onto a hidden broadcast as interference decays.",
    count=1,
    speed=1.0,
    spread=0.8,
    inscription="HELLO EARTH",
)
add(
    "wax_pool",
    "Melt the Rainbow",
    "Scenes",
    "A169-4 · A169-5 · A169-7",
    "Burn a row of candles and watch each drop join its matching pool.",
    count=7,
    speed=1.0,
    spread=0.55,
)

add(
    "ice_trail",
    "Under the Ice",
    "Scenes",
    "A171-4 · A171-5 · A171-7",
    "A winding skate trail reveals a sleeping animal beneath the ice.",
    count=1,
    speed=1,
    rounds=2,
    spread=0.92,
)

add(
    "island_rise",
    "Volcanic Island",
    "Scenes",
    "A173-4 · A173-5 · A173-7",
    "Raise a volcano and erupt into a plume of drifting ash.",
    count=56,
    speed=1,
    spread=1,
)

add(
    "count_sheep",
    "Counting Sheep",
    "Scenes",
    "A175-4 · A175-5 · A175-7",
    "Jump the fence and trade places with the sleeper on the final pass.",
    count=1,
    speed=1,
    rounds=5,
    spread=0.87,
)

add(
    "float_room",
    "Weightless Room",
    "Scenes",
    "A176-4 · A176-5 · A176-7",
    "Float a stack of books and furniture past a window.",
    count=4,
    speed=1,
    spread=1,
)

add(
    "join_drops",
    "Two Drops Meet",
    "Scenes",
    "A177-4 · A177-5 · A177-7",
    "Combine two drops into a larger falling drop.",
    count=2,
    radius=14,
    spread=0.9,
    speed=1,
)

add(
    "balloon_release",
    "One Breath Too Many",
    "Scenes",
    "A182-4 · A182-5 · A182-7",
    "A balloon inflates and then shoots across the room while losing air.",
    count=1,
    spread=1,
    speed=1,
)

add(
    "noodle_pull",
    "Tiny Chef, Giant Noodle",
    "Scenes",
    "A183-4 · A183-5 · A183-7",
    "Chopsticks lift a coil of noodles from a bowl while a tiny chef watches.",
    count=1,
    speed=1,
    rounds=6,
)

add(
    "crab_shelter",
    "Can the Crab Hide?",
    "Scenes",
    "A184-4 · A184-5 · A184-7",
    "A crab runs between shells and hides under one just before the tide arrives.",
    count=1,
    arms=3,
    speed=1.2,
)

add(
    "globe_escape",
    "Snow Globe Jailbreak",
    "Scenes",
    "A186-4 · A186-5 · A186-7",
    "Snow falls inside a globe until a door opens and the snowman walks out.",
    count=65,
    speed=1,
    spread=0.9,
)

add(
    "stripe_keys",
    "Who Stole the Stripes?",
    "Scenes",
    "A189-4 · A189-5 · A189-7",
    "A zebra loses its stripes in sequence as they drop onto a keyboard.",
    count=9,
    speed=1,
)

add(
    "moon_mail",
    "The Moon Has Mail",
    "Scenes",
    "A190-4 · A190-5 · A190-7",
    "An envelope departs a blue planet and loops around the moon before arriving.",
    count=1,
    speed=1,
    rounds=1,
)

add(
    "split_face",
    "Two Halves of a Face",
    "Scenes",
    "A191-4 · A191-5 · A191-7",
    "The expressions on either side of a split face change independently.",
    count=1,
    rounds=4,
    speed=1,
)

add(
    "ladder_loop",
    "The Impossible Ladder",
    "Scenes",
    "A192-4 · A192-5 · A192-7",
    "A smiley climbs a closed square ladder and the step counter rises around four sides.",
    count=1,
    tiles=9,
    speed=1,
)

add(
    "tree_age",
    "Rings in the Wood",
    "Scenes",
    "A194-4 · A194-5 · A194-7",
    "A cross section of timber grows an irregular ring for each passing year.",
    count=44,
    speed=1,
    spread=0.65,
)

add(
    "wish_lamp",
    "One Last Wish",
    "Scenes",
    "A195-4 · A195-5 · A195-7",
    "A purple genie spirals out of a lamp and grants a heart.",
    count=1,
    speed=1,
    rounds=2,
)

add(
    "ant_bridge",
    "A Bridge of Ants",
    "Scenes",
    "A197-4 · A197-5 · A197-7",
    "Ants form a living bridge and carry a leaf over a sequence of gaps.",
    count=18,
    speed=1,
    rounds=4,
)

add(
    "theater",
    "The Theater Is Empty",
    "Scenes",
    "A199-4 · A199-5 · A199-7",
    "The lights reveal an audience in rows of red seats from front to back.",
    count=1,
    tiles=8,
    speed=1,
)

add(
    "fibonacci_light",
    "Fibonacci Light · Focus",
    "Scenes",
    "A201-2 · A201-3 · A201-4",
    "Fixed ellipse reflects a growing fan between two foci.",
    count=1,
    speed=1,
    spread=1,
    rounds=14,
    light_path='Focus',
)
