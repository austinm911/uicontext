// How an address reads in each country the billing form offers: what the region and the postal code
// are called, whether they're needed, and the postal format.

export interface Country {
	readonly code: string
	readonly name: string
	readonly cityLabel: string
	readonly line2Label: string
	readonly region: { readonly label: string; readonly required: boolean; readonly options?: ReadonlyArray<string> } | null
	readonly postal: { readonly label: string; readonly pattern: RegExp; readonly example: string; readonly numeric: boolean } | null
	/** the postal code is asked first, as forms in Japan do */
	readonly postalFirst: boolean
}

const states = [
	"Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "District of Columbia",
	"Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine",
	"Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada",
	"New Hampshire", "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon",
	"Pennsylvania", "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia",
	"Washington", "West Virginia", "Wisconsin", "Wyoming",
]

const provinces = [
	"Alberta", "British Columbia", "Manitoba", "New Brunswick", "Newfoundland and Labrador", "Northwest Territories",
	"Nova Scotia", "Nunavut", "Ontario", "Prince Edward Island", "Quebec", "Saskatchewan", "Yukon",
]

const australianStates = ["Australian Capital Territory", "New South Wales", "Northern Territory", "Queensland", "South Australia", "Tasmania", "Victoria", "Western Australia"]

export const countries: ReadonlyArray<Country> = [
	{
		code: "US", name: "United States", cityLabel: "City", line2Label: "Apartment, suite, etc.", postalFirst: false,
		region: { label: "State", required: true, options: states },
		postal: { label: "ZIP code", pattern: /^\d{5}(-\d{4})?$/u, example: "94107", numeric: true },
	},
	{
		code: "CA", name: "Canada", cityLabel: "City", line2Label: "Apartment, suite, etc.", postalFirst: false,
		region: { label: "Province", required: true, options: provinces },
		postal: { label: "Postal code", pattern: /^[A-Z]\d[A-Z] ?\d[A-Z]\d$/u, example: "K1A 0B1", numeric: false },
	},
	{
		code: "GB", name: "United Kingdom", cityLabel: "Town or city", line2Label: "Flat, building, etc.", postalFirst: false,
		region: { label: "County", required: false },
		postal: { label: "Postcode", pattern: /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/u, example: "SW1A 1AA", numeric: false },
	},
	{
		code: "DE", name: "Germany", cityLabel: "City", line2Label: "Address line 2", postalFirst: false,
		region: null,
		postal: { label: "Postcode", pattern: /^\d{5}$/u, example: "10115", numeric: true },
	},
	{
		code: "JP", name: "Japan", cityLabel: "City, ward or town", line2Label: "Building and room", postalFirst: true,
		region: { label: "Prefecture", required: true },
		postal: { label: "Postal code", pattern: /^\d{3}-?\d{4}$/u, example: "100-0001", numeric: true },
	},
	{
		code: "AU", name: "Australia", cityLabel: "Suburb", line2Label: "Apartment, unit, etc.", postalFirst: false,
		region: { label: "State or territory", required: true, options: australianStates },
		postal: { label: "Postcode", pattern: /^\d{4}$/u, example: "2000", numeric: true },
	},
	{
		code: "IE", name: "Ireland", cityLabel: "Town or city", line2Label: "Address line 2", postalFirst: false,
		region: { label: "County", required: true },
		// Eircodes are new enough that not every address has one yet
		postal: null,
	},
]

export const countryOf = (code: string) => countries.find((c) => c.code === code)
