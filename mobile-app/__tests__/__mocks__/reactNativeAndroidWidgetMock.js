module.exports = {
  FlexWidget: 'FlexWidget',
  TextWidget: 'TextWidget',
  ImageWidget: 'ImageWidget',
  OverlapWidget: 'OverlapWidget',
  registerWidgetTaskHandler: jest.fn(),
  requestPinWidget: jest.fn(async () => true),
  requestWidgetUpdate: jest.fn(async ({ renderWidget }) => {
    if (typeof renderWidget === 'function') {
      await renderWidget({
        widgetName: 'KconCarousel4x2',
        widgetId: 1,
        width: 320,
        height: 180,
        screenInfo: {
          screenHeightDp: 800,
          screenWidthDp: 390,
          density: 3,
          densityDpi: 440,
          fontScale: 1,
        },
      });
    }
  }),
};
