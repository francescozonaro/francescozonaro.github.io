// "Via Luigi Griffini 16, Crema" from an OpenStreetMap search result, or its
// full address when it has no street or town.
export function shortAddress({ address = {}, display_name }) {
  const street = [address.road, address.house_number].filter(Boolean).join(" ");
  const town = address.city ?? address.town ?? address.village ?? address.municipality;
  return (street && town ? `${street}, ${town}` : display_name).slice(0, 300);
}
