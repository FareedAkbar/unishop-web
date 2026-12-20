"use client";
import React from "react";

type Props = {
  height?: number;
};

const EMBED_MAP_URL =
  "https://www.google.com/maps?q=UniShop,+University+of+Wollongong&ll=-34.40755818806117,150.87911127658157&z=16&output=embed";

const Map = ({ height = 500 }: Props) => {
  return (
    <div
      style={{
        width: "100%",
        height: `${height}px`,
        borderRadius: "10px",
        overflow: "hidden",
      }}
    >
      <iframe
        title="UniShop UOW Location"
        src={EMBED_MAP_URL}
        width="100%"
        height="100%"
        style={{ border: 0 }}
        loading="lazy"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
      />
    </div>
  );
};

export default Map;
