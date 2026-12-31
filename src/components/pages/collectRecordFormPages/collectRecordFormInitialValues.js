import { dateFormat } from '../../../library/strings/dateFormat'
import { hasNonEmptyValue } from '../../../library/hasNonEmptyValue'
import { toIncludeBleachingFormValue } from '../../../library/bleachingStatus'

const getCollectRecordDataInitialValues = (collectRecord) => {
  const collectRecordData = collectRecord?.data

  return {
    observers: collectRecordData?.observers ?? [],
  }
}

const getSampleInfoInitialValues = (collectRecord) => {
  const collectRecordSampleEventData = collectRecord?.data?.sample_event

  return {
    site: collectRecordSampleEventData?.site ?? '',
    management: collectRecordSampleEventData?.management ?? '',
    sample_date: dateFormat(collectRecordSampleEventData?.sample_date) ?? '',
  }
}

const getTransectInitialValues = (collectRecord, sampleUnit) => {
  const collectRecordSampleUnitData = collectRecord?.data?.[sampleUnit]

  // radios dont complain when initial value is undefined (because they have a value already and checked is the state that changes), but other inputs types do
  // we also dont want 'not reported' (has empty string value) to be selected by default, this is why some of these properties dont default to an ampty string, but others do
  return {
    depth: collectRecordSampleUnitData?.depth ?? '',
    number: collectRecordSampleUnitData?.number ?? '',
    label: collectRecordSampleUnitData?.label ?? '',
    len_surveyed: collectRecordSampleUnitData?.len_surveyed ?? '',
    width: collectRecordSampleUnitData?.width,
    sample_time: collectRecordSampleUnitData?.sample_time ?? '',
    size_bin: collectRecordSampleUnitData?.size_bin,
    reef_slope: collectRecordSampleUnitData?.reef_slope,
    relative_depth: collectRecordSampleUnitData?.relative_depth,
    visibility: collectRecordSampleUnitData?.visibility,
    current: collectRecordSampleUnitData?.current,
    tide: collectRecordSampleUnitData?.tide,
    notes: collectRecordSampleUnitData?.notes,
  }
}

const getBenthicPhotoQuadratAdditionalValues = (collectRecord) => {
  const benthicPhotoQuadratData = collectRecord?.data?.quadrat_transect

  // Default to 1 only when the field is missing. A cleared field is saved as null and stays empty.
  return {
    quadrat_number_start:
      benthicPhotoQuadratData?.quadrat_number_start === undefined
        ? 1
        : benthicPhotoQuadratData.quadrat_number_start,
    quadrat_size:
      benthicPhotoQuadratData?.quadrat_size === undefined
        ? 1
        : benthicPhotoQuadratData.quadrat_size,
    num_quadrats: benthicPhotoQuadratData?.num_quadrats ?? '',
    num_points_per_quadrat: benthicPhotoQuadratData?.num_points_per_quadrat ?? '',
  }
}

const getIsIntervalSizeAsStart = ({ interval_size, interval_start, is_interval_size_as_start }) => {
  const isSyncedFlag = is_interval_size_as_start ?? true
  const hasBothValues = hasNonEmptyValue(interval_size) && hasNonEmptyValue(interval_start)

  if (!isSyncedFlag || !hasBothValues) {
    return isSyncedFlag
  }

  return Number(interval_size) === Number(interval_start)
}

const getBenthicPitAdditionalValues = (collectRecord) => {
  const data = collectRecord?.data

  return {
    interval_start: data?.interval_start ?? '',
    interval_size: data?.interval_size ?? '',
    is_interval_size_as_start: getIsIntervalSizeAsStart({ ...data }),
  }
}

// Benthic PIT and LIT. A record with no include_bleaching opens as No.
const getIncludeBleachingInitialValues = (collectRecord) => {
  return {
    include_bleaching: toIncludeBleachingFormValue(collectRecord?.data?.include_bleaching),
  }
}

const getHabitatComplexityAdditionalValues = (collectRecord) => {
  const data = collectRecord?.data

  return {
    is_interval_size_as_start: getIsIntervalSizeAsStart({ ...data }),
    interval_size: data?.interval_size ?? '',
    interval_start: data?.interval_start ?? '',
  }
}

const getBleachingQuadratCollection = (collectRecord) => {
  const quadratCollection = collectRecord?.data?.quadrat_collection

  return {
    depth: quadratCollection?.depth ?? '',
    number: quadratCollection?.number ?? 1,
    label: quadratCollection?.label ?? '',
    quadrat_size: quadratCollection?.quadrat_size ?? '',
    width: quadratCollection?.width,
    sample_time: quadratCollection?.sample_time ?? '',
    size_bin: quadratCollection?.size_bin,
    relative_depth: quadratCollection?.relative_depth,
    visibility: quadratCollection?.visibility,
    current: quadratCollection?.current,
    tide: quadratCollection?.tide,
    notes: quadratCollection?.notes,
  }
}

export {
  getBenthicPhotoQuadratAdditionalValues,
  getBenthicPitAdditionalValues,
  getBleachingQuadratCollection,
  getCollectRecordDataInitialValues,
  getHabitatComplexityAdditionalValues,
  getIncludeBleachingInitialValues,
  getSampleInfoInitialValues,
  getTransectInitialValues,
}
