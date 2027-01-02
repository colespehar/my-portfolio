export const arcadeBreakdown = {
	"overview": "The goal was an arcade that belongs on a living room wall. It had to look like furniture, work with one knob and one button, and have something worth looking at when nobody is playing. I designed it in two sizes, an oak wall frame and a 3D-printed desk version. Each has its own controller, and the wall frame has its own C++ firmware.",
	"skills": [
		[
			"Embedded Software",
			"C++ firmware for the ESP32, with 22 modes, saved settings and a USB console"
		],
		[
			"Software Testing",
			"Simulated hardware, so the firmware can be run and tested on a computer"
		],
		[
			"Mechanical Design",
			"An oak and metal wall frame and a 3D-printed desk case, modelled in CAD"
		],
		[
			"Electronics",
			"LED matrix panels, signal buffering, microcontrollers and physical controls"
		]
	],
	"systemText": "On the wall frame, one microcontroller reads the controls, runs the current mode and redraws the whole display.",
	"system": [
		[
			"Inputs",
			[
				"Knob: change mode, move, set brightness",
				"Button: play, pause or open settings",
				"USB: typed commands and pictures",
				"Wi-Fi: the time of day"
			]
		],
		[
			"Controller",
			[
				"ESP32-WROOM-32",
				"C++ firmware with 22 modes",
				"Settings saved in flash memory"
			]
		],
		[
			"Display",
			[
				"Buffer board: 3.3 V signals to 5 V",
				"Four 64 × 32 LED panels in a chain",
				"Driven as one 64 × 128 screen"
			]
		]
	],
	"decisions": [
		[
			"Separate Strength from Looks",
			"The metal frame is designed to take the weight. The oak carries no load, so it can be shaped purely for how it looks."
		],
		[
			"Keep the Games Apart from the Hardware",
			"The games, menus and drawing code never touch a pin. The same code runs on the ESP32 or on a computer, where it can be tested without a board."
		],
		[
			"Stay Dark Until Ready",
			"The display is designed to stay switched off until the firmware has checked its panel layout and started the driver. The first picture is a dim test pattern."
		],
		[
			"Turn the Frame, Not the Controls",
			"Portrait or landscape, the knob and button stay in the same spot on the frame. The firmware rotates the picture instead, so no moving parts are needed."
		],
		[
			"Never Miss a Turn",
			"Drawing a full frame takes time, so the firmware also reads the knob between rows. If it misses a step, it lines itself up again at the next click."
		],
		[
			"Never a Blank Screen",
			"Left alone, the games play themselves. An abandoned game goes back to its demo, and automatic mode changes the picture every 30 seconds."
		]
	],
	"details": [
		[
			"Oak Outside, Metal Inside",
			"The wall frame comes apart in layers: oak face, oak sides, LED panels, metal frame and back cover. Two uprights and five crossbars are meant to carry the weight, so the oak only has to look good."
		],
		[
			"Room Behind the Screen",
			"The four LED panels mount on eight metal bars, with space behind them for the electronics and wiring. The back cover comes off, and its 46 vents sit clear of the metal frame."
		],
		[
			"A Desk Case in Printable Pieces",
			"The desk case is too tall for a 256 mm printer, so it splits into four corners and a two-part back. Recessed plates join the corners, and the nuts for the back sit in printed pockets. Two bars hold the LED panel, and the controls share one plate on the side."
		]
	],
	"specs": [
		[
			"Display",
			"64 × 128 on the wall, 32 × 64 on the desk"
		],
		[
			"Wall Frame",
			"420 × 740 × 80 mm"
		],
		[
			"Desk Frame",
			"218 × 421 × 65 mm"
		],
		[
			"Modes",
			"22 games, animations, timers and message cards"
		],
		[
			"Frame Rate Target",
			"30 frames a second"
		],
		[
			"Orientation",
			"Designed for portrait or landscape"
		],
		[
			"Brightness",
			"Four steps, a night limit and sleep hours"
		],
		[
			"Clock",
			"Set over Wi-Fi, or by hand over USB"
		]
	],
	"software": [
		[
			"ArcadeCore.h",
			"C++",
			"All 22 modes, the pixel font, the menu, the timers, and the logic that reads the knob and button. It makes no hardware calls."
		],
		[
			"ArcadeFrame.ino",
			"C++, Arduino",
			"Connects the core to the ESP32: LED driver, controls, saved settings, Wi-Fi clock and a USB command console."
		],
		[
			"OrientationMap.h",
			"C++",
			"Turns each pixel for portrait or landscape, then finds the right light on the right panel."
		],
		[
			"HardwareConfig.h",
			"C++",
			"Keeps the pins, panel order and brightness limit in one place, and stops a build that would switch on the display with the wrong board."
		],
		[
			"Firmware tests",
			"C++, Python",
			"Programs that play the games, press the buttons, and make the storage and Wi-Fi fail on purpose."
		],
		[
			"picture_commands.py",
			"Python, Pillow",
			"Shrinks any picture to 16 × 32 pixels and turns it into commands for the USB console."
		],
		[
			"rebuild.py",
			"Python, CadQuery",
			"Regenerates the revised case parts and back cover, and stops if a part is invalid or a clearance fails."
		],
		[
			"Workshop guide",
			"HTML, JavaScript",
			"A single-file guide with 52 narrated video lessons, parts lists and a measurement record."
		],
		[
			"Screen concepts",
			"JavaScript",
			"Draws the frame and its screens on this page, one light at a time, with the Canvas API."
		]
	],
	"verification": "The firmware is tested on a computer, with stand-ins for the display, controls, storage and Wi-Fi. One program runs 63 checks on the rules of the games and menus. Another maps every pixel through 1,544 combinations of rotation and panel layout. The CAD script measures clearances between parts. It now checks every vent too, because an earlier version of the wall frame’s back cover had all of its vents blocked by the metal behind it.",
	"parts": [
		[
			"Display",
			[
				[
					"LED panel, 64 × 32, 5 mm spacing",
					"4 wall, 1 desk",
					"Tile together into one screen"
				],
				[
					"Smoked acrylic, 3 mm",
					"1 wall",
					"Front sheet, 340 × 660 mm"
				],
				[
					"Clear acrylic, 1 mm",
					"1 desk",
					"Front sheet"
				]
			]
		],
		[
			"Electronics",
			[
				[
					"ESP32-WROOM-32 board",
					"1 wall",
					"Runs the wall frame"
				],
				[
					"Buffer board",
					"1 wall",
					"Steps the ESP32’s signals up for the panels"
				],
				[
					"Adafruit MatrixPortal S3",
					"1 desk",
					"Controller for the desk frame"
				],
				[
					"Knob and button",
					"1 set each",
					"Change modes, move, play and pause"
				],
				[
					"5 V, 6 A power supply",
					"1 desk",
					"Powers the desk frame’s LED panel"
				]
			]
		],
		[
			"Wall Structure",
			[
				[
					"Metal frame",
					"1",
					"Two uprights and five crossbars that carry the weight"
				],
				[
					"Metal panel bar",
					"8",
					"Two behind each LED panel"
				],
				[
					"Oak face and sides",
					"8 pieces",
					"The visible case, with mitred corners"
				]
			]
		],
		[
			"Desk Structure",
			[
				[
					"Printed case corner",
					"4",
					"Form the case and hold the front sheet"
				],
				[
					"Printed joint plate",
					"4",
					"Join the corners from behind"
				],
				[
					"Printed support bar",
					"2",
					"Hold the LED panel"
				],
				[
					"Printed back cover",
					"1, in two halves",
					"Vented, and comes off as one panel"
				],
				[
					"Printed foot",
					"2",
					"Move to another side for landscape"
				]
			]
		]
	],
	"tools": [
		[
			"Languages",
			"C++, Python, JavaScript"
		],
		[
			"Firmware",
			"Arduino framework, HUB75 DMA display library"
		],
		[
			"CAD",
			"CadQuery, with STEP and STL export"
		],
		[
			"Materials",
			"Oak, metal and 3D-printed PETG"
		]
	],
	"lead": "An oak picture frame with a 64 × 128 LED display inside, designed to run games, animations, timers and a clock."
};

export const plotterBreakdown = {
	"overview": "The goal was to turn an ordinary 48 × 36 inch whiteboard into a drawing machine without altering the board. The frame clips around its edges, a beam travels across it, and a carriage on the beam moves a standard marker. I designed the mechanics in code, so the machine can be refitted to a board’s real measurements.",
	"skills": [
		[
			"Mechanical Design",
			"A belt-driven motion system, a sprung pen mechanism and printed brackets"
		],
		[
			"CAD as Code",
			"3D parts and a full assembly generated by Python scripts"
		],
		[
			"Electronics",
			"Stepper motors, a servo, limit switches and a motion controller"
		],
		[
			"Technical Writing",
			"An illustrated build guide with twelve video lessons"
		]
	],
	"systemText": "Drawings reach the controller as G-code, the standard language of CNC machines. It moves the three motors together and raises or lowers the pen.",
	"system": [
		[
			"Inputs",
			[
				"Drawing as G-code",
				"Three limit switches for homing",
				"Pause button"
			]
		],
		[
			"Controller",
			[
				"Jackpot3 board",
				"FluidNC firmware",
				"24 V supply"
			]
		],
		[
			"Motion",
			[
				"Two motors: beam, left and right",
				"One motor: carriage, up and down",
				"Servo: pen up and down"
			]
		]
	],
	"decisions": [
		[
			"Drive Both Ends of the Beam",
			"The beam is over a metre tall. A motor at the top and another at the bottom are there to keep one end from lagging behind the other."
		],
		[
			"Write the CAD in Python",
			"Every board is slightly different. Parts written as code can be measured, changed, regenerated and checked by other scripts."
		],
		[
			"Clip On, Don’t Drill",
			"The rails take their position from the board’s own rim, so the whiteboard itself needs no holes."
		],
		[
			"Give the Pen a Home",
			"A dock beside the board holds a cap for the marker, with a cone to guide the tip in."
		]
	],
	"details": [
		[
			"Sprung Pen Carriage",
			"A whiteboard is never perfectly flat, so the pen isn’t held rigidly. A servo presses on a spring, and the spring presses the marker, which is meant to keep the pressure even. Two return springs are there to lift the tip if the power goes out."
		],
		[
			"Parametric Clips and Rails",
			"Eight printed clips locate the rails from the edge of the board. Python draws the clips, rails and wood backers from one file of measurements, so a small change in the board’s size means editing a number, not redrawing parts."
		]
	],
	"specs": [
		[
			"Board",
			"1219 × 914 mm (48 × 36 inches)"
		],
		[
			"Accuracy Target",
			"±0.3 mm on a 100 mm square"
		],
		[
			"Long-Line Target",
			"Within 0.5 mm over 1 metre"
		],
		[
			"Pen Target",
			"5 mm clear when up, 3 mm of spring when down"
		]
	],
	"software": [
		[
			"model.py",
			"Python, CadQuery",
			"Reads the measurements, generates the clips, backers, dock and controller case, and assembles the whole machine in 3D."
		],
		[
			"Part scripts",
			"Python, CadQuery",
			"Fifteen scripts that generate the moving parts, including the pen carrier, servo mount, belt clamps and pulley guards."
		],
		[
			"motion.py",
			"Python",
			"Places the motors, belts, wheels and beam for any pen position."
		],
		[
			"review.py",
			"Python",
			"Moves the model through set positions and measures where moving parts overlap fixed ones."
		],
		[
			"verify.py",
			"Python",
			"Reopens the exported files and reports on solid geometry and gaps in the print meshes."
		],
		[
			"Build guide",
			"HTML, JavaScript",
			"A single-file guide with video lessons, a parts calculator and a measurement record."
		]
	],
	"verification": "The model is checked by script as well as by eye. One script steps the assembly through its travel looking for collisions, and another inspects the exported files. I also ran a full design review of the parts, code and guide, logging each finding by severity and root cause to feed the next revision.",
	"parts": [
		[
			"Frame",
			[
				[
					"Aluminium V-slot rail, 1500 mm",
					"5",
					"The frame and the moving beam"
				],
				[
					"Printed rim clip",
					"8",
					"Line the rails up with the board"
				],
				[
					"Wood backer",
					"2",
					"Sit behind the top and bottom rails"
				]
			]
		],
		[
			"Motion",
			[
				[
					"NEMA 17 stepper motor",
					"3",
					"Two for the beam, one for the carriage"
				],
				[
					"6 mm toothed belt",
					"10 m",
					"Connects the motors to what they move"
				],
				[
					"V-wheel kit",
					"3",
					"Roll the beam and the carriage along the rails"
				]
			]
		],
		[
			"Pen",
			[
				[
					"MG90S servo",
					"1",
					"Raises and lowers the marker"
				],
				[
					"Spring",
					"3",
					"One for pressure, two for lift"
				]
			]
		],
		[
			"Electronics",
			[
				[
					"Jackpot3 controller",
					"1",
					"Runs the motors and the servo"
				],
				[
					"Limit switch",
					"3",
					"Give the machine its starting position"
				],
				[
					"24 V power supply",
					"1",
					"Powers the controller and motors"
				]
			]
		]
	],
	"tools": [
		[
			"Languages",
			"Python, JavaScript, HTML"
		],
		[
			"CAD",
			"CadQuery, with STEP and STL export"
		],
		[
			"Making",
			"3D printing in PETG and carbon-fibre PETG"
		],
		[
			"Motion Control",
			"FluidNC firmware and G-code"
		]
	],
	"lead": "A three-motor drawing machine that fits around a whiteboard and is designed to draw on it with an ordinary marker."
};

