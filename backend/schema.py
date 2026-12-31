import json
from functools import lru_cache
from pathlib import Path
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from .collection import entries, references
from .objectives import objectives
from .variation import axes, flag_pool, questions

ROOT = Path(__file__).resolve().parents[1]
templates: dict[str, tuple[str, str, str, dict[str, Any]]] = {
    "escape_circle": (
        "Orbit Break",
        "Escape",
        "Bounce through the rotating aperture to score.",
        {"count": 16, "speed": 1.4, "gap": 64, "gravity": 240, "bounce": 0.98},
    ),
    "peg_race": (
        "Plinko Rush",
        "Race",
        "Drop through staggered pegs. First to the finish stripe takes the lead.",
        {"count": 18, "gravity": 540, "bounce": 0.77, "rows": 8},
    ),
    "pendulum": (
        "Phase Choir",
        "Harmonics",
        "Length-graded pendulums strike a chord as each crosses center.",
        {"count": 22, "speed": 1.2, "spread": 0.7, "radius": 9, "falling_fan": False},
    ),
    "vortex": (
        "Tidal Core",
        "Particles",
        "Spiral inward under radial drag, then pulse back into orbit.",
        {"count": 84, "speed": 1.8, "pull": 55, "radius": 5},
    ),
    "territory": (
        "Chromatic Clash",
        "Competition",
        "Rival swarms convert opposing tiles on impact. Win the most ground.",
        {"count": 6, "speed": 1.3, "tiles": 16},
    ),
}


templates.update(entries)


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, allow_inf_nan=False)


# Larger pools require bounded contact work. Heart formation uses a spatial grid.
BODY_LIMITS = {
    "rps": 108,
    "signal_lock": 1,
    "wax_pool": 16,
    "edge_rescue": 1,
    "conveyor_pick": 20,
    "magnet_lift": 24,
    "untie_knot": 180,
    "square_escape": 400,
    "plus_arena": 302,
    "corner_twins": 420,
    "ripple_gates": 760,
    "infection": 139,
    "brick": 230,
    "parabola": 322,
    "heart": 156,
    "gate_drop": 2,
    "slit_focus": 256,
    "mirror_home": 320,
    "meeting_waves": 256,
    "rainbow_store": 240,
    "confocal_duet": 240,
    "flat_focus": 400,
    "quartets": 240,
    "brick_orbit": 145,
    "diamond": 114,
    "tile_rivals": 197,
    "silk_loop": 144,
    "stadium_split": 500,
    "focus_gates": 500,
    "boost_race": 8,
    "caustic_bloom": 360,
    "cusp_triplets": 500,
    "prism_rain": 900,
    "hourglass_split": 128,
    "fork_tree": 128,
    "focal_relay": 400,
    "gravity_reactor": 800,
    "infinity_break": 138,
}


def pool_rules():
    # The magnet requires two articulated strands.
    rules = [
        {
            "if": {"properties": {"template": {"const": key}}},
            "then": {"properties": {"count": {"maximum": maximum}}},
        }
        for key, maximum in BODY_LIMITS.items()
    ]
    for template, control, condition, minimum in (
        ("fusion", "fusion_vessel", {"const": "Circuit"}, 3),
        ("rps", "rps_arena", {"not": {"const": "Classic"}}, 3),
        ("gold_star", "star_pattern", {"not": {"const": "Classic"}}, 6),
    ):
        rules.append({
            "if": {
                "required": [control, "template"],
                "properties": {"template": {"const": template}, control: condition},
            },
            "then": {"properties": {"count": {"minimum": minimum}}},
        })
    rules.append(
        {
            "if": {
                "required": ["shell_style"],
                "properties": {
                    "template": {"const": "shell_game"},
                    "shell_style": {"enum": ["Split cups", "Orbs"]},
                },
            },
            "then": {"properties": {"count": {"minimum": 2, "maximum": 6}}},
        }
    )
    rules.append(
        {
            "if": {"properties": {"template": {"const": "magnet_lift"}}},
            "then": {"properties": {"count": {"minimum": 8}}},
        }
    )
    rules.append(
        {
            "if": {"properties": {"template": {"enum": list(BODY_LIMITS)}}},
            "else": {"properties": {"count": {"maximum": 100}}},
        }
    )
    rules.append(
        {
            "if": {
                "required": ["paint_mode"],
                "properties": {
                    "template": {"const": "paint_flood"},
                    "paint_mode": {"const": "Trio"},
                },
            },
            "then": {"properties": {"count": {"minimum": 3}}},
        }
    )
    rules.append(
        {
            "if": {
                "required": ["paint_mode"],
                "properties": {
                    "template": {"const": "paint_flood"},
                    "paint_mode": {"const": "Quartet"},
                },
            },
            "then": {"properties": {"count": {"minimum": 4}}},
        }
    )
    return {"allOf": rules}


class Scene(Strict):
    model_config = ConfigDict(json_schema_extra=pool_rules())
    wall_mode: Literal["Classic", "Convert"] = Field(
        "Classic", description="Brick rule"
    )
    merge_shape: Literal["Grid", "Ring"] = Field("Grid", description="Merge layout")
    orbit_shape: Literal["Ellipse", "Wave", "Crosscourt", "Circle"] = Field(
        "Ellipse", description="Harvest path"
    )
    duel_layout: Literal["Diagonal", "Parallel", "Stacked"] = Field(
        "Diagonal", description="Racer layout"
    )
    ring_gaps: int = Field(1, ge=1, le=4, description="Openings per ring")
    pair_style: Literal["Classic", "Bonded", "Bubbles"] = Field("Classic", description="Pair interaction and appearance")
    gold_duel: bool = Field(False, description="Gold versus all blue racers, one point per ring")
    cluster_targets: bool = Field(False, description="Swing a grouped train of plus targets")
    shuttle_targets: bool = Field(False, description='Swing one plus opposite a sliding row')
    pendulum_keys: bool = Field(False, description='Pluck a rainbow of swinging strings')
    star_swaps: int = Field(0,ge=0,le=60,description="Light swaps (0 uses cycles)")
    star_pattern: Literal["Classic", "Counterturn", "Spiral", "Ripple", "Switch"] = Field("Classic", description="Light shuffle")
    star_lanes: int = Field(2, ge=2, le=5, description="Constellation rings")
    attention_size: int = Field(4,ge=3,le=7,description="Board size")
    gate_route: Literal["Classic","Circle","Square","Hexagon","Heart","Star","Clover","Diamond","Ripple","Rounded","Whirlpool","Ramps"] = Field("Classic",description="Multiplier course")
    gate_reverse: bool = Field(False,description="Mirror the route")
    gate_turns: int = Field(4, ge=2, le=6,description="Spiral turns")
    gate_factors: Literal["Seeded","2x2x2x2x3","3x2x3x3","2x3x2x2x2","2x2x5x2","3x3x2x2x2","2x4x2x3","5x2x3x2","2x2x2x2x2x2","3x2x2x5","2x3x3x2x2","2x5x2x5x2x5","3x3x3x3x3x3","2x4x2x4x2","7x2x7x2x7","2x2x2x2x2x2x2x2x2x2","5x2x5x3x2","2x3x5x7x3","4x3x4x3x4","2x2x2x3x10","5x4x3x2x2x5"] = Field("Seeded",description="Gate factors")
    rps_arena: Literal["Classic","Hourglass","Island","Gate","Open","Pillars","Twin lanes","Whirlpool","Trio","Diagonal"] = Field("Classic",description="Battle arena")
    lone_team: Literal["Balanced","Rock","Paper","Scissors","Corner","Paper pair","Rock wave","Mirrored"] = Field("Balanced",description="Starting teams")
    sprint_style: Literal["Classic","Seeded","Grand Prix","Stadium","Drill","Ocean","Rocket","Downhill","Buggy","Penguin","Bike","Meteor"] = Field("Classic",description="Month race style")
    sprint_hazards: bool = Field(False,description="Mechanical hazards")
    sprint_boosts: int = Field(8,ge=1,le=24,description="Boost rounds")
    blink_face: Literal["Classic","Seeded","Headphones","Panda","Robot","Frog","Fox","Owl","Cat","Moon","Bear"] = Field("Classic",description="Wink character")
    blink_pattern: Literal["Mixed","Pairs","Switch","Offbeat","Echo","Shuffle","Double time"] = Field("Mixed",description="Cue rhythm")
    blink_beats: int = Field(15,ge=3,le=48,description="Total lane beats")
    cut_subject: Literal["Giza","Fruit","Dragon Fruit","Kiwi","Pineapple","Strawberry","Games","PUBG","Call of Duty","Rocket League","Minecraft","Valorant","Cricket","Babar Azam","Virat Kohli","MS Dhoni","Football","Lionel Messi","C. Ronaldo","Neymar Jr","Seeded","Landmarks","Cars","Lahore","Agra","Paris","Honshu","Rio de Janeiro","Sydney","Aventador","F40","911","Chiron","Supra","Animals","Red Panda","Tiger","Macaw","Giraffe"] = Field("Seeded",description="Picture subject")
    cut_grid: Literal["32","64","128","256"] = Field("128",description="Final grid width")
    cut_pattern: Literal["Alternating","Vertical first","Seeded"] = Field("Alternating",description="Cut order")
    memory_mode: Literal["Classic","Corners","Tunnel","Peripheral","Rows","Switch","Gap"] = Field("Classic",description="Attention task")
    rhythm_task: Literal["Classic","Pitch","Softest","Echo","Bells","Bend","Thumbs","Freeze","Missing","Reverse","Coincide"] = Field("Classic",description="Rhythm task")
    breath_mode: Literal["Classic","Meter","Ocean","Release"] = Field("Classic",description="Breath guide")
    scene_subject: Literal["Classic","Seeded","Midnight Pines","Desert Caravan","Beyond Saturn","City After Rain","Snow Summit","Lantern Flight","Ocean Beacon","Bamboo Moon","Deep Orbit","Island Dusk"] = Field("Classic",description="Scene subject")
    ink_style: Literal["Pendulum","Splashes","Drops","Brush"] = Field("Splashes",description="Ink brush")
    bead_layout: Literal["Classic","Cyclone","Reunion","Disk","Heart","Saturn","Square","Twin helix","Petals","Infinity","Crown","Silk","Fountains","Polygon","Lantern"] = Field("Classic", description="Bead layout")
    ring_value: Literal[
        "Final five",
        "Repeat","Bonus", "Single", "Triple"] = Field(
        "Bonus", description="Ring scoring"
    )
    damage_rule: Literal["Seeded","Fibonacci","Double","Square","Triple","Cube","Factorial","Prime square","Combo"] = Field("Fibonacci",description="Solo damage sequence")
    swarm_damage: int = Field(4,ge=1,le=10000,description="Damage per swarm hit")
    first_hp: int = Field(609,ge=1,le=10000000,description="First wall HP")
    second_hp: int = Field(1826,ge=1,le=10000000,description="Second wall HP")
    third_hp: int = Field(4329,ge=1,le=10000000,description="Third wall HP")
    claim_shape: Literal["Damage race",
        "Fork","Ring", "Wall", "Mosaic", "Checker", "Barbell"] = Field(
        "Ring", description="Claim layout"
    )
    brick_shape: Literal[
        "Skull",
        "Shield",
        "Eye",
        "Crescent",
        "Wall", "Potion", "Rocket", "Butterfly", "Pyramid", "Clover", "Hexagon", "Hourglass", "Castle"
    ] = Field("Wall", description="Brick layout")
    race_track: Literal["Lobes", "Diamond"] = Field("Lobes", description="Track shape")
    drain_layout: Literal[
        "Sliding door", "Twin drains", "Peg storm", "Triple trap", "Pinwheel",
        "Hourglass", "Orbit", "Diagonal", "Zigzag", "Split lanes", "Funnel", "Snake", "Pin ring",
        "Staggered", "Spiral", "Side pockets",
    ] = Field("Sliding door", description="Drain layout")
    drain_count: int = Field(0, ge=0, le=4, description="Exits (0 uses layout)")
    peg_radius: int = Field(52, ge=12, le=96, description="Pin radius")
    drain_reset: bool = Field(False, description="Reset at capacity")
    escape_yield: int = Field(3, ge=2, le=8, description="New balls per escape")
    wake_style: Literal[
        "Classic", "Phosphor", "Arcs", "Smoke", "Prism", "Ripples",
        "Sparks", "Stardust", "Flux", "Plankton", "Plasma", "Pixels", "Laser", "Aurora", "Splash",
        "Corona", "Vapor", "Ink", "Cosmic", "Embers",
        "Spectrum", "Cavitation", "Lattice", "Afterglow",
        "Smoke rings", "Glow leak", "Thermal", "Supernova", "Frost",
        "Bells", "Marimba", "Singing bowl", "Glass", "Kalimba",
        "Steelpan", "Chime tubes", "Glockenspiel", "Vibraphone", "Ceramic",
        "Bamboo", "Laser harp", "Carillon", "Granite", "Guitar",
        "Handpan", "Celesta", "Tuning fork", "Tongue drum", "Forge",
        "Crotales", "Wind chimes", "Xylophone", "Rainstick", "Pipe organ",
        "Lithophone", "Goblets", "Bass marimba", "Music box", "Symphony",
    ] = Field("Classic", description="Wake style")
    split_speed: int = Field(300, ge=100, le=900, description="Split below speed")
    rotor_pins: Literal[
        "Fractal boundary", "Rolling petals", "Spiral siphon", "Vibrating pivot", "Butterfly orbit",
        "Cell fracture", "Precession", "Ferrofluid", "Center rift", "Field synthesis",
        "Granite rollers", "Shredder belt", "Cross shears", "Stepping walls", "Citadel",
        "Hyperbolic rim", "Star chords", "Quasicrystal", "Twist ribbon", "Hypercube",
        "Fractal pegs", "Standing waves", "Territories", "Constant width", "Golden vanes",
        "Hex births", "Inverted rim", "Mirror sectors", "Portal rim", "Magnetic cage",
        "Geodesics", "Harmonics", "Shear fluid", "Gimbal", "Tunneling",
        "Shears", "Laser fan", "Mill twins", "Closing cell", "Swing blades", "Radial rams",
        "Acid bath", "Speed filter", "Drop gates", "Screw press", "Twin vent", "Conveyor",
        "Steel jaws", "Needle bed", "Rim flails", "Laser sieve", "Petal iris", "Drop hammer",
        "Wake spokes", "Wake rim", "Wake poles", "Wake polygon",
        "Tiers",
        "Sweep",
        "Sunburst",
        "Stack",
        "Spike gears",
        "Solar charge",
        "Slats",
        "Shutters",
        "Shock hub",
        "Shells",
        "Satellites",
        "Rooms",
        "Press jaws",
        "Piston",
        "Pendulums",
        "Peg racks",
        "Lanes",
        "Ladders",
        "Keys",
        "Jet fans",
        "Iris",
        "Twin bottles", "Spill shelves", "Ceiling", "Annulus", "Funnel gate",
        "Split bin", "Bottle", "Twin feeds", "Baffles", "Octagon rotor",
        "Hopper",
        "Terraces", "Trapdoor", "U bend", "Spiral chute", "Peg bin",
        "Fuse",
        "Duet",
        "Divider",
        "Dipole shield",
        "Dam",
        "Cups",
        "Crescent",
        "Crank",
        "Cradle",
        "Cracks",
        "Clocks",
        "Cells",
        "Bridge",
        "Bricks",
        "Breach",
        "Bowling",
        "Bending shelves",
        "Beam",
        "Armor",
        "None",
        "Rings",
        "Spiral",
        "Rows",
        "Spectrum",
        "Rails",
        "Funnels",
        "Pinwheels",
        "Cascade",
        "Trapdoors",
        "Chutes",
        "Shallows",
        "Staggered",
        "Helix",
        "Warped",
        "Levers",
        "Slopes",
        "Pockets",
        "Funnel",
        "Halos",
        "Shelves",
        "Wheels",
        "Flippers",
        "Honeycomb",
        "Triangles",
        "Chimes",
        "Needles",
        "Stepped",
        "Growth pins",
        "Density pins",
        "Osmosis pins",
        "Thermal pins",
        "Shell pins",
        "Pair pins",
        "Mercury pins",
        "Light pins",
        "Tier pins",
        "Vented pins",
        "Bowl pins",
        "Orbit bumpers",
        "Team pins",
        "Flash pins",
        "Pulse sectors",
        "Broken halo",
        "Crossed rails",
        "Pulse ring",
        "Flared ramps",
        "Pulse wells",
        "Swing gates",
        "Corner pins",
        "Paired ramps",
        "Spiral rails",
        "Checkpoint pins",
        "Cluster pins",
        "Dipole pins",
        "Compound pins",
        "Pollination pins",
        "Tree core",
        "Droplet pins",
        "Lattice pins",
        "Takeover pins",
        "Charge pins",
        "Molten pins",
        "Giant core",
        "Implosion core",
        "Heat cycle pins",
        "Evolution pins",
        "Ink pins",
    ] = Field("None", description="Pin layout")
    accretion_mode: Literal["Recycle", "Consume"] = Field(
        "Recycle", description="Accretion flow"
    )
    breathing_floor: bool = Field(False, description="Undulating checkerboard surface")
    pinwheel: bool = Field(False, description="Pulse the twist of each spiral arm")
    comb_wave: bool = Field(False, description="Wave-shaped cyan and cream combs")
    beacon_sweep: bool = Field(False, description="Sweep until the beam finds the boat")
    radial_gauge: bool = Field(False, description="Radial lines and measuring gauge")
    equal_groups: bool = Field(False, description="Compare equal groups")
    transit: bool = Field(False, description="Continue past totality")
    last_ring: bool = Field(False, description="Final crossing wins")
    twin_orbits: bool = Field(
        False, description="Opposing inner and outer target orbits"
    )
    repair_shape: Literal["Gear", "Cat", "Heart"] = Field("Gear", description="Missing piece puzzle")
    square_tracks: bool = Field(False, description="Travel along nested square perimeters")
    leaf_boat: bool = Field(False, description="Fall from a tree and unfold a sail on landing")
    pulse_spin: bool = Field(False, description="Rotate targets as the formation contracts")
    left_columns: int = Field(0, ge=0, le=10, description="Initial left columns (0 uses layout)")
    right_columns: int = Field(0, ge=0, le=10, description="Initial right columns (0 uses layout)")
    tie_rows: int = Field(0, ge=0, le=7, description="Rows of five for equal squares (0 uses tiles)")
    single_rail: bool = Field(False, description="One rainbow bead per rail with consecutive frequencies")
    slow_pearl: bool = Field(False, description="Track a single gold pearl above faster rails")
    star_bounce: bool = Field(False, description="Launch a falling star from an elastic rainbow")
    bowl_pins: int = Field(4, ge=3, le=12, description="Equally spaced bowl deflectors")
    odd_even: bool = Field(False, description="Alternate opposing red and cyan rails")
    roller_reveal: bool = Field(False, description="Unroll a mountain panorama horizontally")
    sock_escape: bool = Field(False, description="Release a spinning sock through the washer door")
    pancake: bool = Field(False, description="Flip a pancake and finish with butter")
    first_to: int = Field(0, ge=0, le=20, description="Points to win before rings run out (0 disables)")
    door_eyes: bool = Field(False, description="Reveal eyes behind the final door")
    ink_race: bool = Field(False, description="Race rising ink to the surface")
    vertical_rain: bool = Field(False, description="Bounce droplets in neighboring vertical lanes")
    contour_shape: Literal["Classic", "Circle", "Heart", "Soft square", "Twins", "Bloom", "Polygon", "Infinity", "Petals", "Stack", "Butterfly", "Ellipse", "Ripple", "Triangle pack", "Sunburst", "Crystal pair", "Pinwheel", "Solar system"] = Field(
        "Classic", description="Contour shape"
    )
    layer_count: int = Field(18, ge=5, le=36, description="Fill layers")
    plug_charge: bool = Field(False, description="Connect the plug and fill the heart in stages")
    pulse_targets: bool = Field(False, description="Move plus targets together toward and away from center")
    cut_levels: int = Field(0, ge=0, le=7, description="Recursive triangle cuts (0 for point construction)")
    pin_distance: int = Field(0, ge=0, le=245, description="Bowl pin radius from center (0 for automatic)")
    umbrella_rain: bool = Field(False, description="Sound a chime when rain hits an umbrella")
    gate_count: int = Field(4, ge=1, le=8, description="Number of rotating checkpoint gates")
    future_mirror: bool = Field(False, description="Let a reflected marble anticipate the next bounce")
    paired_targets: bool = Field(False, description="Move plus signs in translating pairs")
    bake_loaf: bool = Field(False, description="Bake scored dough instead of popping kernels")
    wave_targets: bool = Field(False, description="Oscillate targets in vertical lanes")
    petals: int = Field(0, ge=0, le=10, description="Radial petals (0 for original clock)")
    pixel_reveal: bool = Field(False, description="Rotate a cloud of colored pixels into letters")
    turn_steps: int = Field(0, ge=0, le=4, description="Segments between domino lanes (0 automatic)")
    bridge_below: bool = Field(False, description="Insert bridge from the opposite side")
    bridge_row: int = Field(0, ge=0, le=12, description="Drop row (0 for automatic)")
    bridge_position: float = Field(0.5, ge=0.1, le=0.9, description="Bridge position along row")
    arena_turn: float = Field(0,ge=-180,le=180,description="Arena rotation in degrees")
    team_set: Literal["Classic","Garage","Games","Ocean","Jungle","Food","Sports","Flight","Elements","Snacks","Reptiles","Instruments","Bugs","Transit","Fruit","Spooky","Mixed"] = Field("Classic",description="Team badges (Classic uses numbers or flags)")
    flag_teams: bool = Field(False, description="Play with country flags and a scoreboard")
    arena_sides: int = Field(0, ge=0, le=12, description="Arena sides (0–2 for circle)")
    feather_sneeze: bool = Field(False, description="Tickle the nose until the monster sneezes")
    ring_rows: bool = Field(False, description="Use rows for the ring grid dimension")
    center_dots: bool = Field(False, description="Show dots inside the five-by-five rings")
    growing_hub: bool = Field(False, description="Grow the central hub with the population")
    sunlight: bool = Field(False, description="Follow the last open window slat")
    clear_tiles: bool = Field(False, description="Clear diagonals to reveal text")
    stitch: bool = Field(False, description="Sew the opening closed instead of revealing the sky")
    tunnels: bool = Field(False, description="Choose a seeded exit through the mountain")
    storm_crossing: bool = Field(False, description="Ride out rain until sunrise")
    layered_shells: bool = Field(False, description="Impact strips a protective ring")
    drifting_seed: bool = Field(False, description="Carry a seed on the wind before sprouting")
    nested_targets: bool = Field(False, description="Counter-rotate targets on nested tracks")
    reversible_pairs: bool = Field(False, description="Split promoted pairs back into two lower tiers")
    line_targets: bool = Field(
        False, description="Rotate the plus targets in a straight row"
    )
    prism_mode: Literal["Split", "Reverse"] = Field(
        "Split", description="Direction of light through the prism"
    )
    center_target: bool = Field(False, description="Fixed center with rocking orbit")
    mirror_targets: bool = Field(False, description="Mirror targets horizontally")
    storm: bool = Field(False, description="Collect water into a thundercloud")
    radial_clock: bool = Field(False, description="Link beads on radial spokes")
    ribbon_loop: bool = Field(
        False, description="Link beads into a moving closed ribbon"
    )
    fold: bool = Field(False, description="One bead per mirrored track")
    paper_folds: bool = Field(False, description="Fold a sheet before its flight")
    retain_rotor: bool = Field(False, description="Keep rotor after burst")
    bead_clusters: bool = Field(False, description="Draw each marble as a cluster of small beads")
    mass_gravity: bool = Field(
        False, description="More massive marbles feel stronger central attraction"
    )
    web_inward: bool = Field(False, description="Build spokes first and weave inward")
    alignment_mode: Literal[
        "Two cycles",
        "Tilt wave",
        "Balance",
        "Total eclipse",
        "Compass arms",
        "Phase match",
        "Slot brick",
        "Melon cut",
        "Cascade wave",
        "Star reels",
        "Chain links",
        "Tornado wave",
        "Hourglass wave",
        "Tracks",
        "Gold",
        "Bridge",
        "Heart",
        "Signals",
        "Rail wave",
        "Two currents",
        "Diamond wave",
        "Twisted ladder",
        "Square frame",
        "Diamond pause",
        "Level bars",
        "Marble rails",
        "Comets",
        "Follow gold",
        "Circle wave",
        "Capsule landing",
        "Spokes",
        "Ports",
        "Missing petal",
        "Clock hands",
        "Moving gates",
        "Parking",
        "Pocket",
        "Racers",
        "Figure eight",
        "Corner",
        "Notches",
        "Counter",
    ] = Field("Tracks", description="Alignment layout")
    merge_ladder: Literal["Numbers","Browsers","Dev tools","Seeded"] = Field("Numbers",description="Merge ladder")
    merge_goal: int = Field(6,ge=2,le=8,description="Final form rank")
    fusion_vessel: Literal["Classic", "Beaker", "Circuit"] = Field("Classic", description="Merge vessel")
    circuit_path: Literal["Braid", "Orbit", "Rush", "Knot", "Wave"] = Field("Braid", description="Fusion routes")
    circuit_teams: Literal["Mint Pink", "Sky Peach", "Coral Sky", "Gold Aqua", "Lilac Lime", "Ice Rose", "Violet Mint", "Pink Cyan", "Aqua Lilac", "Ice Peach", "Cyan Rose"] = Field("Mint Pink", description="Tally colors")
    team_margin: int = Field(1, ge=0, le=12, description="Extra leaders above half (0 random)")
    feed_pattern: Literal["Center", "Twin", "Scatter", "Pulse"] = Field("Center", description="Feed pattern")
    bumper_count: int = Field(0, ge=0, le=5, description="Beaker bumpers")
    min_rank: int = Field(1, ge=1, le=5, description="Lower drop rank (1 gives 2)")
    max_rank: int = Field(2, ge=1, le=5, description="Upper drop rank (5 gives 32)")
    tilt_force: int = Field(0, ge=0, le=500, description="Sideways gravity")
    shuffle_pattern: Literal["Independent", "Cross", "Mirror", "Alternating", "Rush", "Bluff", "Relay", "Reversal"] = Field(
        "Independent", description="Shuffle pattern"
    )
    shell_style: Literal["Cups", "Cards", "Split cups", "Orbs"] = Field("Cups", description="Shuffle objects")
    odd_mode: Literal[
        "Original", "Subtle", "Dotted", "Arrows", "Swing", "Penguins", "Turned"
    ] = Field("Original", description="Ring difference")
    size_layout: Literal["Horizontal", "Stacked"] = Field(
        "Horizontal", description="Disc layout"
    )
    bar_style: Literal["Original", "Needle"] = Field(
        "Original", description="Scan style"
    )
    kernel_finale: Literal["Classic", "Smile"] = Field(
        "Classic", description="Final kernel"
    )
    sky_mode: Literal["Moons", "Choir", "Layers"] = Field("Moons", description="Orbital pattern")
    starters: int = Field(1, ge=1, le=8, description="Starting marbles")
    dispatch_mode: Literal["Sprint", "Dispatch", "Mixed left"] = Field(
        "Sprint", description="Lift mode"
    )
    separate_panels: bool = Field(False, description="Slide squares apart on reveal")
    cyan_panels: bool = Field(False, description="Use cyan squares on stripes")
    contrast_mode: Literal["Panels", "Stripes", "Pink stripes", "Coral stripes"] = Field(
        "Panels", description="Contrast layout"
    )
    count_mode: Literal["Lights", "Compare", "Eyes"] = Field(
        "Lights", description="Counting task"
    )
    flag_choices: bool = Field(False, description="Show three choices")
    stroke_layout: Literal[
        "Deck", "Branch", "Elbow", "Skyline", "Ladder", "Hook", "Bridge", "Stepped", "Corners", "Corner loop", "Tall loop", "Right wing", "Forked tail", "Serpent", "Twin windows", "Diagonal steps", "Double arch", "Flagpole", "Courtyard"
    ] = Field("Deck", description="Path puzzle")
    fit_motion: Literal[
        "Slide", "Turn", "Seven", "Eight", "Nine", "Ten", "Eleven", "Keys"
    ] = Field("Slide", description="Piece motion")
    beat_shape: Literal["Ball", "Square"] = Field("Ball", description="Beat shape")
    dish_mode: Literal["Continuous", "Shutter"] = Field(
        "Continuous", description="Dish mode"
    )
    chain_mode: Literal[
        "Classic",
        "Joined",
        "Gapped",
        "Vertical",
        "Drop",
        "Reverse drop",
        "Vertical gate",
        "Shortcut",
    ] = Field("Classic", description="Chain mode")
    mirror_mode: Literal["Flat", "Bent"] = Field("Flat", description="Mirror mode")
    mirror_layout: Literal["Single", "Trefoil", "Quatrefoil"] = Field(
        "Single", description="Mirror layout"
    )
    paddle_color: Literal["Palette", "Coral", "Ice", "Gold", "Violet", "Mint"] = Field(
        "Palette", description="Paddle color"
    )
    paddle: Literal[
        "Original",
        "Straight",
        "Elbow",
        "Whirl",
        "Hook",
        "Ripple",
        "Fork",
        "Split",
        "Seeded",
    ] = Field("Original", description="Paddle shape")
    field_mode: Literal[
        "Dipole",
        "Toroid",
        "Coriolis",
        "Quadrupole",
        "Saddle",
        "Vortices",
        "Binary",
        "Whirlpool",
        "Pulse",
        "Compass",
        "Halo",
        "Oval",
        "Orbiting poles",
        "Twin currents",
        "Turning saddle",
        "Shockwave",
        "Spiral",
    ] = Field("Dipole", description="Gravity field")
    formation: Literal["Orbit", "Heart", "Survival"] = Field(
        "Orbit", description="Infection ending"
    )
    oval_layers: int = Field(3, ge=2, le=5, description="Oval gates per side")
    shell_layout: Literal[
        "Accelerating","Independent", "Triads", "Opposed", "Reversals", "Narrowing"] = Field(
        "Independent", description="Shell grouping"
    )
    focal_length: int = Field(46, ge=28, le=66, description="Focal length")
    peg_sway: int = Field(0, ge=0, le=24, description="Peg sway")
    pink_speed: float = Field(1.0, ge=0.6, le=1.8, description="Pink domino speed multiplier")
    light_scene: Literal["Windows", "Midnight", "Neon"] = Field("Windows", description="Lighting sequence")
    path_ratio: float = Field(1.24, ge=1.05, le=1.34, description="Path ratio")
    slit_width: int = Field(7, ge=2, le=30, description="Slit width")
    pin_shape: Literal["Circle", "Heart", "Butterfly", "Lotus"] = Field(
        "Circle", description="Pin shape"
    )
    target_shape: Literal["Star", "Candy", "Meteor", "Jewel"] = Field(
        "Star", description="Capture target"
    )
    light_path: Literal["Focus", "Swivel", "Twins", "Corners", "Petals", "Tumble", "Suns", "Hops", "Loops", "Lanes", "Heart", "Braid", "Star", "Spiral", "Square", "Waves", "Rose", "Tide", "Rings", "Knot"] = Field("Focus", description="Light path")
    step_path: Literal["Alternating", "Staircase", "Moons", "Invisible"] = Field(
        "Alternating", description="Note path"
    )
    paint_mode: Literal["Duel", "Trio", "Quartet", "Rollers"] = Field(
        "Duel", description="Paint teams"
    )
    crank_style: Literal["Straight", "Swept"] = Field(
        "Straight", description="Crank style"
    )
    prism_exit: Literal["Shower", "Roof"] = Field("Roof", description="Prism release")
    strike_goal: int = Field(124, ge=1, le=1200, description="Roof strike target")
    after_burst: Literal["Settle", "Scatter"] = Field(
        "Settle", description="After burst"
    )
    spin: float = Field(0.0, ge=-2, le=2, description="Frame spin (rad/s)")
    transit_goal: int = Field(97, ge=1, le=400, description="F2 transits to release")
    focus_mode: Literal["Cascade", "Transit"] = Field("Cascade", description="Release")
    wells: int = Field(1, ge=1, le=2, description="Gravity wells")
    goal: Literal["Continuous", "Finish", "Fill & burst"] = "Continuous"
    distinct_flags: bool = Field(False, description="Distinct flag designs")
    question_order: str = Field(
        "",
        max_length=256,
        pattern="^[a-zA-Z,]*$",
        description="Explicit quiz answers in round order",
    )
    variation: Literal["Classic", "Dynamic"] = "Classic"
    region: Literal[
        "World",
        "Africa",
        "Asia",
        "Europe",
        "North America",
        "South America",
        "Oceania",
        "Antarctica",
    ] = "World"
    difficulty: Literal["All", "Starter", "Challenge"] = "All"
    countries: str = Field(
        "", max_length=1000, pattern=r"^[a-zA-Z, ]*$", description="Country codes"
    )
    reveal: Literal["Mixed", "Shutters", "Blinds", "Tiles", "Iris"] = "Mixed"
    schema_version: Literal["1.0"] = "1.0"
    template: str = Field("escape_circle", json_schema_extra={"enum": list(templates)})
    fuse_shape: Literal["Cherry", "Crown", "Bloom", "Moon"] = Field(
        "Cherry", description="Fuse shape"
    )
    housing: Literal["Round", "Rounded square"] = "Round"
    arms: int = Field(4, ge=2, le=12, description="Arms / repeats")
    rounds: int = Field(4, ge=1, le=20, description="Cycles")
    stroke: int = Field(175, ge=50, le=212, description="Travel")
    rings: int = Field(5, ge=2, le=15, description="Layers")
    bend: float = Field(0.8, ge=0, le=1.7, description="Curvature")
    cooldown: float = Field(0.4, ge=0.1, le=1.5, description="Recharge time")
    version: Literal["1.0"] = "1.0"
    name: str = Field(
        "Orbit Break", min_length=1, max_length=64, pattern=r"^[^\x00-\x1f]+$"
    )
    seed: int = Field(42, ge=0, le=2147483647)
    count: int = Field(
        16, ge=1, le=max(BODY_LIMITS.values()), description="Active bodies"
    )
    radius: int = Field(9, ge=3, le=15, description="Body radius")
    rows: int = Field(8, ge=4, le=12, description="Peg rows")
    tiles: int = Field(16, ge=8, le=24, description="Grid size")
    spread: float = Field(0.7, ge=0.2, le=1, description="Length spread")
    pull: int = Field(55, ge=15, le=120, description="Inward pull")
    gravity: int = Field(240, ge=0, le=700, description="Gravity")
    speed: float = Field(1.4, ge=0.3, le=4, description="Speed")
    gap: int = Field(64, ge=25, le=120, description="Opening angle")
    bounce: float = Field(0.98, ge=0.75, le=1, description="Restitution")
    palette: Literal["Aurora", "Sorbet", "Solar", "Chrome"] = "Aurora"
    background: str = Field("#090d1b", pattern="^#[a-fA-F0-9]{6}$")
    trails: bool = True
    glow: bool = True
    sparks: bool = True
    hud: bool = True
    tower_symbol: Literal["Heart", "Star", "Moon", "Seeded"] = Field(
        "Heart", description="Window pattern"
    )
    inscription: str = Field(
        "", max_length=18, description="Sand lettering (blank for seeded word)"
    )
    tile_layout: Literal["Classic", "Wide left", "Columns", "Wide strip", "Right strip", "Equal squares"] = Field(
        "Classic", description="Tile arrangement"
    )
    falling_fan: bool = Field(False, description="Falling fan")
    crystal_style: Literal["Classic", "Stellar"] = Field(
        "Classic", description="Crystal style"
    )
    feeder_layout: Literal[
        "Single", "Twin plinko", "Rocking ramps", "Seesaws", "Domino pivots"
    ] = Field("Single", description="Feeder layout")
    caption: str = Field("", max_length=40)
    zoom: float = Field(1, ge=0.6, le=1.1)
    audio: bool = True
    volume: float = Field(0.65, ge=0, le=1)
    pitch: int = Field(0, ge=-12, le=12)
    width: int = Field(1080, ge=240, le=2560, multiple_of=2)
    height: int = Field(1920, ge=240, le=2560, multiple_of=2)
    fps: Literal[24, 30, 60] = 30
    duration: int = Field(10, ge=1, le=120)
    quality: int = Field(19, ge=14, le=32)
    format: Literal["mp4", "webm"] = "mp4"

    @model_validator(mode="before")
    @classmethod
    def migrate_lighting(cls, data: Any) -> Any:
        if isinstance(data, dict) and data.get("template") in ("midnight_spark", "neon_sign"):
            return data | {"template": "tower_lights", "light_scene": "Neon" if data["template"] == "neon_sign" else "Midnight"}
        return data

    @model_validator(mode="after")
    def budget(self):
        if self.template not in templates:
            raise ValueError("Unknown template")
        if (
            self.template == "paint_flood"
            and self.paint_mode == "Trio"
            and self.count < 3
        ):
            raise ValueError("Trio needs at least three brushes")
        if (
            self.template == "paint_flood"
            and self.paint_mode == "Quartet"
            and self.count < 4
        ):
            raise ValueError("Quartet needs at least four brushes")
        if self.template == "fusion" and self.fusion_vessel == "Circuit" and self.count < 3:
            raise ValueError("A majority circuit needs at least three participants")
        if self.template == "gold_star" and self.star_pattern != "Classic" and self.count < 6:
            raise ValueError("Two constellation lanes need at least six lights")
        if self.template == "rps" and self.rps_arena != "Classic" and self.count < 3:
            raise ValueError("Choose at least three competitors")
        if self.template == "shell_game" and self.shell_style in ("Split cups","Orbs") and not 2 <= self.count <= 6:
            raise ValueError("Choose two to six objects per row")
        if self.template == "magnet_lift" and self.count < 8:
            raise ValueError("Magnet lift needs at least eight links")
        limit = BODY_LIMITS.get(self.template, 100)
        if self.count > limit:
            raise ValueError(f"This template supports at most {limit} bodies")
        if self.goal != "Continuous" and self.goal != templates[self.template][3].get(
            "goal", "Finish"
        ):
            raise ValueError("This template does not support this goal")
        if self.template == "thread" and self.team_set != "Classic" and not 2 <= self.count <= 6:
            raise ValueError("Choose two to six teams")
        if self.template == "thread" and self.team_set == "Classic" and self.flag_teams and (
            not 2 <= self.count <= 6
            or len(flag_pool(self.region, self.difficulty, self.countries, self.distinct_flags)) < self.count
        ):
            raise ValueError("Choose two to six teams and enough unique countries")
        if self.question_order:
            questions(self.model_dump())
        if (
            self.template == "flag"
            and self.variation == "Dynamic"
            and (
                len(
                    flag_pool(
                        self.region,
                        self.difficulty,
                        self.countries,
                        self.distinct_flags,
                    )
                )
                < self.rounds
            )
        ):
            raise ValueError("Choose more countries or fewer rounds")
        if self.width * self.height > 3686400:
            raise ValueError("Maximum 3.69 megapixels")
        return self


@lru_cache(maxsize=1)
def registry():
    fields = Scene.model_json_schema()["properties"]
    return [
        {
            "id": k,
            "name": n,
            "category": c,
            "reference": references.get(k, ""),
            "description": d,
            "objective": objectives[k] if "goal" not in p else d,
            "parameters": list({"goal": "Finish", **p}),
            "body_limit": BODY_LIMITS.get(k, 100),
            "axes": axes(
                k,
                p,
                fields
                | {"count": fields["count"] | {"maximum": BODY_LIMITS.get(k, 100)}},
            ),
            "defaults": Scene.model_validate(
                dict(
                    template=k,
                    name=n,
                    variation="Dynamic",
                    distinct_flags=k == "flag",
                    **({"count": 1} if k in ("frog_catch", "gift_swing") else {}),
                    **{"goal": "Finish", **p},
                )
            ).model_dump(),
        }
        for k, (n, c, d, p) in templates.items()
    ]


CONTROL_LABELS = json.loads((ROOT / "packages/control-labels.json").read_text())


def control_summary(template: dict[str, Any]) -> dict[str, Any]:
    """Describe the authored controls, leaving full scene validation to Scene."""
    defaults = template["defaults"]
    goal = defaults["goal"]
    labels = CONTROL_LABELS.get(template["id"], CONTROL_LABELS.get(goal, {}))
    fields = Scene.model_json_schema()["properties"]
    controls = {}
    for key in template["parameters"]:
        spec = fields[key]
        details = {
            field: spec[field]
            for field in ("type", "minimum", "maximum", "enum", "maxLength")
            if field in spec
        }
        details["default"] = defaults[key]
        details["label"] = labels.get(key, spec.get("description", key.capitalize()))
        if key == "count":
            details["maximum"] = template["body_limit"]
            if template["id"] == "magnet_lift":
                details["minimum"] = 8
        if key == "goal":
            details["enum"] = list(dict.fromkeys([goal, "Continuous"]))
        controls[key] = details
    return {
        "template": template["id"],
        "name": template["name"],
        "objective": template["objective"],
        "controls": controls,
    }


if __name__ == "__main__":
    (ROOT / "packages/contract.json").write_text(
        json.dumps(
            {"schema": Scene.model_json_schema(), "templates": registry()}, indent=2
        )
    )
