/* SPDX-License-Identifier: MIT */

#include "art.h"
#include <zmk/activity.h>

#if !defined(CONFIG_ZMK_SPLIT) || defined(CONFIG_ZMK_SPLIT_ROLE_CENTRAL)
#define ART_WIDTH 112
#else
#define ART_WIDTH 136
#endif

// The display is mounted in portrait orientation. Each clockwise-rotated
// I1 frame starts with its own two-entry LVGL palette.
#define ART_HEIGHT 68
#define ART_STRIDE (ART_WIDTH / 8)
#define FRAME_BYTES (2 * sizeof(lv_color32_t) + ART_STRIDE * ART_HEIGHT)
#define FRAME_MS 1000
#define IDLE_FRAME_MS 5000

static const LV_ATTRIBUTE_MEM_ALIGN LV_ATTRIBUTE_LARGE_CONST uint8_t frames[] = {
#include <temper_frames.inc>
};

#define FRAME_COUNT (sizeof(frames) / FRAME_BYTES)
_Static_assert(sizeof(frames) % FRAME_BYTES == 0 && FRAME_COUNT > 1, "Invalid Temper animation");

static lv_image_dsc_t frame = {
    .header.magic = LV_IMAGE_HEADER_MAGIC,
    .header.cf = LV_COLOR_FORMAT_I1,
    .header.w = ART_WIDTH,
    .header.h = ART_HEIGHT,
    .header.stride = ART_STRIDE,
    .data_size = FRAME_BYTES,
    .data = frames,
};

static uint32_t last_frame;
static size_t index_in_loop;

// Runs on the existing LVGL work queue. No separate animation thread or
// inter-half traffic. Keep the current frame while Sys shows the BT profiles.
static void advance_frame(lv_timer_t *timer) {
    lv_obj_t *image = lv_timer_get_user_data(timer);
    enum zmk_activity_state activity = zmk_activity_get_state();
    if (activity == ZMK_ACTIVITY_SLEEP || lv_obj_has_flag(image, LV_OBJ_FLAG_HIDDEN)) {
        return;
    }
    if (activity == ZMK_ACTIVITY_IDLE && lv_tick_elaps(last_frame) < IDLE_FRAME_MS) {
        return;
    }

    last_frame = lv_tick_get();
    index_in_loop = (index_in_loop + 1) % FRAME_COUNT;
    frame.data = frames + index_in_loop * FRAME_BYTES;
    lv_obj_invalidate(image);
}

static void stop_animation(lv_event_t *event) {
    lv_timer_delete(lv_event_get_user_data(event));
}

void space_art_init(lv_obj_t *image) {
    index_in_loop = 0;
    frame.data = frames;
    last_frame = lv_tick_get();
    lv_image_set_src(image, &frame);
    lv_timer_t *timer = lv_timer_create(advance_frame, FRAME_MS, image);
    if (timer != NULL) {
        lv_obj_add_event_cb(image, stop_animation, LV_EVENT_DELETE, timer);
    }
}
