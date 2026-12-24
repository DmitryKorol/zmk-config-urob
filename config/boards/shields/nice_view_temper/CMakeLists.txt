if(CONFIG_ZMK_DISPLAY AND CONFIG_NICE_VIEW_WIDGET_STATUS)
  # Use LVGL drawing helpers and the charging icon from the pinned ZMK tree.
  set(nice_view_widgets ${CMAKE_SOURCE_DIR}/boards/shields/nice_view/widgets)
  zephyr_library_include_directories(${CMAKE_SOURCE_DIR}/include ${nice_view_widgets})
  zephyr_library_sources(custom_status_screen.c widgets/art.c)
  zephyr_library_sources(${nice_view_widgets}/bolt.c ${nice_view_widgets}/util.c)

  if(NOT CONFIG_ZMK_SPLIT OR CONFIG_ZMK_SPLIT_ROLE_CENTRAL)
    zephyr_library_sources(widgets/status.c)
    set(temper_scene planet)
  else()
    zephyr_library_sources(widgets/peripheral_status.c)
    set(temper_scene galaxy)
  endif()

  generate_inc_file_for_target(
    ${ZEPHYR_CURRENT_LIBRARY}
    ${CMAKE_CURRENT_SOURCE_DIR}/widgets/space/${temper_scene}.i1
    ${ZEPHYR_BINARY_DIR}/include/generated/temper_frames.inc
  )
endif()
