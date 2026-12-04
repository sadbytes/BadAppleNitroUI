# Bad Apple!! on NitroUI

The demo uses 6,955 source frames at 30 fps with the original soundtrack. Tap **Settings** at the top right to choose the renderer or border mode. Playback pauses while the settings page is open and keeps its current position.

- **Pixels** mounts 12,288 standard NitroUI `View` components at 128 × 96. It uses XOR to change only the pixels that differ from the previous submitted frame.
- **Pixel opacity** keeps the same 12,288 pixel views and toggles the opacity of changed pixels over a black backing view. It uses the regular pixel color updates when a border mode is on.
- **White runs** draws horizontal white runs with a pool of 472 standard NitroUI `View` components over a black backing view. It keeps unchanged runs in the same view slots between consecutive frames.

The grid uses the largest 4:3 area that fits the display. **Refresh fps** counts the display refresh callbacks JavaScript receives each second, including callbacks that keep the same video frame. The counter also shows skipped source frames and the longest gap between source frame submissions since the last restart. Turn off **Show metrics** in Settings to hide the counter. Use system frame timing to measure actual presentation.

In Settings, select **Off**, **All borders**, **Updated only**, or **React renders**. The outlines follow the views in the selected mode. **Updated only** marks visible views updated for the current frame. **React renders** flashes a border when React commits a view.

The soundtrack plays through the [private `nitro-audio` package](https://github.com/sadbytes/nitro-audio). Access to that repository is required for installation.

## Run

Build in release mode for performance measurements.

```sh
bun install
bun run android --device <adb-serial> --release
bun run ios --device <device-udid> --release
```

## Frame data

The 128 × 96 frames come from [Bad Apple!! – Pretext Rendering Experiment](https://github.com/frmlinn/bad-apple-pretext/tree/82633fcc0a508b7a71560183d6faefe2945e8749/public). The shadow animation is by Anira.

To rebuild both frame assets, download the source `frames.bin` to a temporary directory and run `python3 scripts/pack-frames.py /path/to/source/frames.bin`. The script writes the packed runs and pixel bitmaps to `src/assets/playback/`.
