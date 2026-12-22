if(CONFIG_ZMK_DISPLAY AND CONFIG_NICE_VIEW_WIDGET_STATUS)
  # Use LVGL drawing helpers and the charging icon from the pinned ZMK tree.
  set(nice_view_widgets ${CMAKE_SOURCE_DIR}/boards/shields/nice_view/widgets)
  zephyr_library_include_directories(${CMAKE_SOURCE_DIR}/include ${nice_view_widgets})
  zephyr_library_sources(custom_status_screen.c widgets/art.c)
  zephyr_library_sources(${nice_view_widgets}/bolt.c ${nice_view_widgets}/util.c)

  if(NOT CONFIG_ZMK_SPLIT OR CONFIG_ZMK_SPLIT_ROLE_CENTRAL)
    zephyr_library_sources(widgets/status.c)
  else()
    zephyr_library_sources(widgets/peripheral_status.c)
  endif()
endif()
