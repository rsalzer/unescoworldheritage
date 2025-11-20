export async function getSites() {
  const limit = 100;
  let offset = 0;
  let allSites = [];
  let totalCount = 0;

  try {
    // First fetch to get total count and first batch
    const firstBatchUrl = `https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?limit=${limit}&offset=${offset}&order_by=date_inscribed%20desc`;
    const res = await fetch(firstBatchUrl, { next: { revalidate: 3600 } });
    if (!res.ok) throw new Error('Failed to fetch data');
    const data = await res.json();

    totalCount = data.total_count;
    allSites = [...data.results];
    offset += limit;

    // Fetch remaining batches
    const fetchPromises = [];
    while (offset < totalCount) {
      const url = `https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?limit=${limit}&offset=${offset}&order_by=date_inscribed%20desc`;
      fetchPromises.push(fetch(url, { next: { revalidate: 3600 } }).then(r => r.json()));
      offset += limit;
    }

    const results = await Promise.all(fetchPromises);
    results.forEach(result => {
      allSites = [...allSites, ...result.results];
    });

    return allSites.map(record => ({
      id: record.id_no,
      name: record.name_en,
      description: record.short_description_en,
      category: record.category,
      date: record.date_inscribed,
      image: record.main_image_url?.url,
      images: record.images_urls ? record.images_urls.split(', ') : [],
      coordinates: record.coordinates
    })).filter(site => site.coordinates); // Ensure coordinates exist
  } catch (error) {
    console.error('Error fetching sites:', error);
    return [];
  }
}
