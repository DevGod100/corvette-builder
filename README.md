# Corvette Builder

A 3D Corvette configurator for Windows, with Israeli prices. Pick a C8 (Stingray, E-Ray, Z06, ZR1 or ZR1X), change almost everything on it, and see what it would cost.

| | |
| --- | --- |
| ![Red C8 in the Jerusalem garage by day](docs/garage.jpg) | ![Blue C8 in the garage at night](docs/garage-night.jpg) |
| ![Black C8 on a city street](docs/city.jpg) | ![Silver C8 on a desert road](docs/desert.jpg) |

## What it does

- **Photo quality:** when you stop moving, the picture is worked out again light ray by light ray. It needs a graphics card with WebGPU. Without one the app shows the normal live view.
- **Look:** paint, 18 finishes, patterns, stripes, wheels, body kits, lights, glass, stance, RGB and interiors from leather to hay.
- **Cameras:** Auto-Focus moves to whatever you are changing. Freestyle leaves the camera to you.
- **Prices in shekels:** each line is marked verified, market or estimate, with its source, who can fit it and a road-use note for Israel.
- **Sound:** start the engine and rev it. It is a real Corvette V8 recording, played at the exact engine speed.
- **Custom Car Builder:** start from a cheap used car, plan a supercar body, cabin, sound and wheels, and watch the total against your budget. It includes a summary of the Israeli rules.
- **Get it built:** one click writes an email to a builder, in Hebrew or English, with pictures and the full build sheet. You check it and send it. Claude can also search the web for the parts.
- **Real cars for sale:** load any Corvette from the saved list of Yad2 ads.
- **Places:** real 360° photos by day, at sunset and in deep shade, studios, and a Jerusalem stone garage.
- **Editions:** save, duplicate and rename builds. The original stays as it was unless you choose Edit.
- **Prints:** a flip-through magazine, a build sheet and wall posters on A4 sheets.
- **Ask Claude:** describe a car in your own words and Claude builds it, using your own API key.
- **Your own parts:** add a part with a price, or load a `.glb` model. Kit parts export as STL.

## Run it

You need [Node.js](https://nodejs.org/) 22 or newer.

```
git clone https://github.com/DevGod100/corvette-builder.git
cd corvette-builder
npm install
npm start
```

`npm run dist` makes a Windows installer in `release/`.

The first start takes about 15 seconds while the graphics are prepared. Later starts take a second or two.

## Claude

Open **Ask Claude** and paste an API key from the [Claude Console](https://platform.claude.com/). Windows encrypts it on your PC, and it is only sent to Anthropic. You can set `ANTHROPIC_API_KEY` instead. Answers are billed to your Console account, and each web search costs about 1 US cent on top. The app uses Claude Opus 5.6, which needs 30-day data retention.

## Accuracy

- The cars are models by independent artists. They show the look and are not workshop measurements.
- The C8 body is a Stingray coupe. Z06, ZR1 and convertible versions are approximated from it.
- The recording is of an older Corvette Z06. The flat-plane Z06 and turbo ZR1 sounds are reworked from it, and the crackle on lift-off is added.
- The Jerusalem garage is a computer-made room, not a photo of a real place. The outdoor places are photos.
- In the Custom Car Builder the donor car itself is not modelled. The app stretches its own supercar body to the donor's real length, width and height.
- The legal summary is not legal advice. Changing a car's structure or body in Israel needs approval before the work starts.
- Prices are asking prices and estimates read on the date shown in the app, not quotes.
- Exported kit parts are concept shapes. Have them checked and fitted by a professional.
- Road notes are guidance. Ask a licensing test centre before you change a real car.

## Credits

The code is MIT. Models and textures keep their own licences: see [CREDITS.md](CREDITS.md).

A fan project, not connected with General Motors. Corvette is a trademark of General Motors.
