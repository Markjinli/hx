/**
 * Static map deep links. No network requests from the page itself: these are
 * ordinary <a href> navigations that hand off to a map app or its web page.
 * Coordinate input follows the GCJ-02 / Amap convention (经度,纬度).
 */

const COORDS_PATTERN = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/;
export const MAP_HOSTS = Object.freeze(["uri.amap.com", "api.map.baidu.com", "maps.apple.com"]);

export function mapQuery(invite) {
  return [invite?.venue, invite?.address].filter(Boolean).join(" · ");
}

export function buildMapLinks(invite) {
  const venue = String(invite?.venue ?? "");
  const address = String(invite?.address ?? "");
  const query = [venue, address].filter(Boolean).join(" ");
  const match = COORDS_PATTERN.exec(String(invite?.coords ?? "").trim());

  if (!match) {
    return [
      { id: "amap", label: "高德地图", href: `https://uri.amap.com/search?keyword=${encodeURIComponent(query)}&src=hx&callnative=1` },
      { id: "baidu", label: "百度地图", href: `https://api.map.baidu.com/geocoder?address=${encodeURIComponent(query)}&output=html&src=hx` },
      { id: "apple", label: "苹果地图", href: `https://maps.apple.com/?q=${encodeURIComponent(query)}` },
    ];
  }

  const lng = match[1];
  const lat = match[2];
  return [
    { id: "amap", label: "高德地图", href: `https://uri.amap.com/marker?position=${encodeURIComponent(`${lng},${lat}`)}&name=${encodeURIComponent(venue)}&src=hx&coordinate=gaode&callnative=1` },
    { id: "baidu", label: "百度地图", href: `https://api.map.baidu.com/marker?location=${encodeURIComponent(`${lat},${lng}`)}&title=${encodeURIComponent(venue)}&content=${encodeURIComponent(address)}&output=html&coord_type=gcj02&src=hx` },
    { id: "apple", label: "苹果地图", href: `https://maps.apple.com/?ll=${encodeURIComponent(`${lat},${lng}`)}&q=${encodeURIComponent(venue)}` },
  ];
}
