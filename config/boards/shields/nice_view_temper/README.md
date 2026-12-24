# nice!view

The nice!view is a low-power, high refresh rate display meant to replace I2C OLEDs traditionally used.

This shield requires that an `&nice_view_spi` labeled SPI bus is provided with _at least_ MOSI, SCK, and CS pins defined.

## Disable custom widget

The nice!view shield includes a custom vertical widget. To use the built-in ZMK one, add the following item to your `.conf` file:

```
CONFIG_ZMK_DISPLAY_STATUS_SCREEN_BUILT_IN=y
CONFIG_ZMK_LV_FONT_DEFAULT_SMALL_MONTSERRAT_26=y
CONFIG_LV_FONT_DEFAULT_MONTSERRAT_26=y
```

## Temper space animation

The left panel shows a sunrise on a rogue planet. The right panel shows a
rotating galaxy. Each half advances independently at 1 frame per second while
active and once every 5 seconds while idle. The animation stops during sleep.
The central display hides the planet and pauses it on the Sys layer to show
the Bluetooth profiles.

Each .i1 file contains 24 clockwise-rotated LVGL frames with a black-on-white
LVGL palette. The pinned Zephyr MONO01 converter reverses the bits on the way
to the LS0xx display, so the physical screens show white on black. Leave
CONFIG_NICE_VIEW_WIDGET_INVERTED disabled to match the icons to the artwork.

The firmware reads precomputed frames from flash. To update the art,
run `node widgets/space/generate.cjs` from this directory and commit both
frame strips. Normal firmware builds use Zephyr's file2hex and do not need Node.
