// The filter panel now lives in ~/features/discover (FilterDiscovery). This
// shape is still what the legacy filter inputs and helpers exchange.
export interface RequestFilterProps {
    key: string,
    type: string,
    name?: string[],
    value: number | string
    disabled?: boolean
}
