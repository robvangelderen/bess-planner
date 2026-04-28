export type Id = string
export type Vec3 = [number, number, number]

export type SemanticClassType =
  | 'container'
  | 'fence'
  | 'surface'
  | 'solarPanel'
  | 'transformer'
  | 'vegetation'
  | 'utilityBuilding'
  | 'infrastructure'
  | 'road'
  | 'gravel'
  | 'grass'
  | 'custom'

export type HexColor = `#${string}`

export type SemanticMetadata = {
  classType: SemanticClassType
  semanticColor?: HexColor
  materialHint?: string
  realismPromptHint?: string
  categoryId?: string
  tags?: string[]
}

export type Transform = {
  position: Vec3
  rotation: Vec3 // radians, XYZ Euler
  scale: Vec3
}

export type GridSettings = {
  enabled: boolean
  sizeMeters: number
  snapEnabled: boolean
  snapRotationDeg: number
}

export type CameraSettings = {
  mode: 'perspective' | 'orthographic'
  topDown: boolean
  position: Vec3
  target: Vec3
}

export type SiteSettings = {
  groundSizeMeters: number
  /** IndexedDB blob key for an optional aerial/site image on the ground plane. */
  groundImageBlobKey?: string
  /** Bumped when the ground image file is replaced so loaders refresh the object URL. */
  groundImageRev?: number
  /** World span along +X mapped to the image width (m). Defaults to {@link groundSizeMeters} when unset. */
  groundImageWidthM?: number
  /** World span along +Z mapped to the image height (m). If unset, derived from width and pixel aspect (no stretch). */
  groundImageHeightM?: number
  /** Shift image center on X (m). */
  groundImageOffsetXM?: number
  /** Shift image center on Z (m). */
  groundImageOffsetZM?: number
  /** Rotate aerial around Y (degrees), e.g. align Google Earth north to scene +Z. */
  groundImageRotationYDeg?: number
  /** When true, the aerial texture is not drawn (grey base plane only); image stays in project for quick toggle back. */
  hideGroundImage?: boolean
}

/** Project-wide hints for AI “realistic still” rendering (combined with per-object semantic hints). */
export type AiPresentationHints = {
  globalMaterialHint?: string
  globalRealismHint?: string
}

export type ProjectMetadata = {
  id: Id
  name: string
  createdAt: number
  updatedAt: number
  version: 1
}

export type AssetSource =
  | { kind: 'builtin' }
  | { kind: 'indexeddb'; blobKey: string }
  /** Served from the repo `models/` folder as `/models/<file>` (dev + production build). */
  | { kind: 'url'; url: string }
  // TODO(v2-cloud): add { kind: 's3' | 'gcs' | 'http', url, headers? }

export type AssetFormat = 'gltf' | 'fbx'

export type AssetRecord = {
  id: Id
  name: string
  type: AssetFormat
  source: AssetSource
  createdAt: number
  updatedAt: number
  meta?: {
    originalFileName?: string
    sizeBytes?: number
  }
}

export type ObjectKind =
  | 'container'
  | 'fence'
  | 'surface'
  | 'solarArray'
  | 'tree'
  | 'bush'
  | 'utilityBlock'
  | 'customModel'

export type BasePlacedObject = {
  id: Id
  kind: ObjectKind
  name: string
  transform: Transform
  locked?: boolean
  visible?: boolean
  /** Foliage placed by surface scatter; removed when parent surface is deleted. */
  scatteredFromSurfaceId?: Id
  semantic: SemanticMetadata
}

export type ContainerPreset = '10ft' | '20ft' | '40ft' | 'custom'

export type ContainerObject = BasePlacedObject & {
  kind: 'container'
  container: {
    preset: ContainerPreset
    widthM: number
    depthM: number
    heightM: number
    color?: HexColor
  }
}

export type FencePath = {
  points: Array<[number, number]> // x,z in meters (y implied 0)
  closed: boolean
}

export type FenceObject = BasePlacedObject & {
  kind: 'fence'
  fence: {
    path: FencePath
    heightM: number
    thicknessM: number
    color?: HexColor
    /** When false, fence panels use solid color only (no optional PNG textures). Default true when omitted. */
    showTexture?: boolean
  }
}

export type SurfaceScatterSettings = {
  /** Grid step along X and Z for candidate planting positions (m). */
  spacingM: number
  /** Random offset applied to each sample before the in-polygon test (m, each axis ±range). */
  positionJitterM: number
  /** 0 = all bushes, 1 = all trees, values between mix randomly. */
  foliageMix: number
}

/** One foliage instance in surface local space (parent at polygon centroid, y up). */
export type SurfaceScatterInstance = {
  kind: 'tree' | 'bush'
  position: Vec3
  rotationY: number
}

export type SurfaceObject = BasePlacedObject & {
  kind: 'surface'
  surface: {
    path: FencePath
    color?: HexColor
    /** Solid height (m) when >0; fill is extruded upward without stretching the top cap UVs. */
    extrudeDepthM?: number
    /** Fill alpha (0–1). */
    opacity?: number
    /** Instanced scatter foliage visibility for this surface only. Default true when omitted. */
    showScatterFoliage?: boolean
    scatter: SurfaceScatterSettings
    /** Instanced foliage (not separate scene objects). */
    scatterInstances?: SurfaceScatterInstance[]
    /** Legacy: IDs of old per-object scatters; removed on next scatter. */
    scatteredObjectIds?: Id[]
  }
}

export type SolarArrayObject = BasePlacedObject & {
  kind: 'solarArray'
  solar: {
    rows: number
    cols: number
    panelWidthM: number
    panelDepthM: number
    gapM: number
    tiltDeg: number
    color?: HexColor
    /**
     * Yaw of the panel grid in degrees (local +Y). The drawn {@link footprint} outline stays fixed;
     * only panel placement and tilt follow this (and tilt). Object transform moves/rotates both.
     */
    panelLayoutRotationYDeg?: number
    /**
     * When set (closed polygon, ≥3 points in object local XZ), panels are placed on a grid
     * fully inside this footprint. {@link rows} / {@link cols} are ignored for layout in that mode.
     */
    footprint?: FencePath
  }
}

export type VegetationObject = BasePlacedObject & {
  kind: 'tree' | 'bush'
  vegetation: {
    radiusM: number
    heightM: number
    color?: HexColor
  }
}

export type UtilityBlockObject = BasePlacedObject & {
  kind: 'utilityBlock'
  utility: {
    widthM: number
    depthM: number
    heightM: number
    color?: HexColor
    subtype?: 'energyHouse' | 'transformer' | 'generic'
  }
}

export type CustomModelObject = BasePlacedObject & {
  kind: 'customModel'
  model: {
    assetId: Id
    /** Default true: render materials from the file. When false, draw meshes with {@link displayColor} only. */
    showTexture?: boolean
    /** Used when {@link showTexture} is false; optional accent when textures are on (reserved). */
    displayColor?: HexColor
  }
}

export type PlacedObject =
  | ContainerObject
  | FenceObject
  | SurfaceObject
  | SolarArrayObject
  | VegetationObject
  | UtilityBlockObject
  | CustomModelObject

export type Project = {
  meta: ProjectMetadata
  site: SiteSettings
  grid: GridSettings
  camera: CameraSettings
  assets: Record<Id, AssetRecord>
  objects: Record<Id, PlacedObject>
  selection: {
    selectedIds: Id[]
  }
  aiPresentation?: AiPresentationHints
}

export type ProjectExportV1 = {
  meta: ProjectMetadata
  site: SiteSettings
  grid: GridSettings
  camera: CameraSettings
  assets: Record<Id, AssetRecord>
  objects: Record<Id, PlacedObject>
  aiPresentation?: AiPresentationHints
  // Optional embedded blobs for uploaded models; can be large.
  embeddedAssets?: Array<{
    assetId: Id
    dataUrl: string
  }>
  /** When present, restores {@link SiteSettings.groundImageBlobKey} from a data URL. */
  embeddedGroundImage?: string
}

