declare module 'papaparse' {
  export interface ParseConfig<T = any> {
    delimiter?: string
    newline?: string
    quoteChar?: string
    escapeChar?: string
    header?: boolean
    dynamicTyping?: boolean | { [headerName: string]: boolean } | ((field: string | number) => boolean)
    preview?: number
    encoding?: string
    step?: (results: ParseResult<T>, parser: any) => void
    complete?: (results: ParseResult<T>, file?: any) => void
    error?: (error: any, file?: any) => void
    download?: boolean
    skipEmptyLines?: boolean | 'greedy'
    comments?: boolean | string
    fastMode?: boolean
    withCredentials?: boolean
    delimitersToGuess?: string[]
  }

  export interface ParseResult<T> {
    data: T[]
    errors: any[]
    meta: {
      delimiter: string
      linebreak: string
      aborted: boolean
      truncated: boolean
      cursor: number
      fields?: string[]
    }
  }

  export function parse<T = any>(input: string | any, config?: ParseConfig<T>): ParseResult<T>
  const Papa: {
    parse: typeof parse
  }
  export default Papa
}

declare module 'leaflet' {
  export interface LatLngExpression {
    lat?: number
    lng?: number
  }
  export interface PathOptions {
    stroke?: boolean
    color?: string
    weight?: number
    opacity?: number
    lineCap?: string
    lineJoin?: string
    dashArray?: string
    dashOffset?: string
    fill?: boolean
    fillColor?: string
    fillOpacity?: number
    fillRule?: string
    bubblingMouseEvents?: boolean
    renderer?: any
    className?: string
  }
  export interface Map {
    invalidateSize(): this
    getZoom(): number
    setZoom(zoom: number): this
    panTo(latlng: any): this
  }
}

declare module 'react-leaflet' {
  import type React from 'react'
  export const MapContainer: React.FC<any>
  export const TileLayer: React.FC<any>
  export const CircleMarker: React.FC<any>
  export const Polygon: React.FC<any>
  export const Rectangle: React.FC<any>
  export const Polyline: React.FC<any>
  export const Marker: React.FC<any>
  export const Popup: React.FC<any>
  export const Tooltip: React.FC<any>
  export const LayersControl: React.FC<any> & {
    BaseLayer: React.FC<any>
    Overlay: React.FC<any>
  }
  export function useMap(): any
}
