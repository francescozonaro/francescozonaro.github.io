// "Via Luigi Griffini 16, Crema" from an OpenStreetMap search result, only
// "Crema" when it has no street, or its full address when it has no town. The
// list shows what follows the last comma, so the town must stay at the end.
export function shortAddress({ address = {}, display_name }) {
  const street = [address.road, address.house_number].filter(Boolean).join(" ");
  const town = address.city ?? address.town ?? address.village ?? address.municipality;
  return (town ? [street, town].filter(Boolean).join(", ") : display_name).slice(0, 300);
}
