declare module 'shpjs' {
  interface ShpFeature {
    type: 'Feature';
    properties?: Record<string, unknown> | null;
    geometry?: { type: string; coordinates: unknown } | null;
  }
  interface ShpFeatureCollection {
    type: 'FeatureCollection';
    features: ShpFeature[];
    fileName?: string;
  }
  export default function shp(
    buffer: ArrayBuffer | string
  ): Promise<ShpFeatureCollection | ShpFeatureCollection[]>;
}
