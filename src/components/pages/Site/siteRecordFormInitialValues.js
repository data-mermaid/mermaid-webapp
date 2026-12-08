const getSiteInitialValues = (siteRecord) => {
  return {
    name: siteRecord?.name ?? '',
    country: siteRecord?.country ?? '',
    exposure: siteRecord?.exposure ?? '',
    reef_type: siteRecord?.reef_type ?? '',
    reef_zone: siteRecord?.reef_zone ?? '',
    notes: siteRecord?.notes ?? '',
    latitude: siteRecord?.location?.coordinates[1] ?? null,
    longitude: siteRecord?.location?.coordinates[0] ?? null,
  }
}

export { getSiteInitialValues }
