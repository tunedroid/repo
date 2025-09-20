import React from 'react';

const SketchfabModel = ({ embedUrl, onClick }) => {
  // Add parameters to the URL to clean up the UI and enable autoplay
  const cleanEmbedUrl = `${embedUrl}?autostart=1&ui_theme=dark&ui_controls=0&ui_infos=0&ui_watermark=0&ui_annotations=0`;

  return (
    <div className="w-full h-full relative" onClick={onClick}>
      <iframe
        title="neptune-sketchfab-model"
        src={cleanEmbedUrl}
        frameBorder="0"
        allow="autoplay; fullscreen; xr-spatial-tracking"
        allowFullScreen
        className="w-full h-full rounded-full overflow-hidden"
      />
      {/* This overlay ensures the onClick event works correctly over the iframe */}
      <div className="absolute inset-0 cursor-pointer"></div>
    </div>
  );
};

export default SketchfabModel;