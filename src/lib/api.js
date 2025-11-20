
export async function getSites() {
  const limit = 100; // Fetching 100 for now to be safe, can increase or paginate
  const url = `https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?limit=${limit}&order_by=date_inscribed%20desc`;

  try {
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) {
      throw new Error('Failed to fetch data');
    }
    const data = await res.json();
    return data.results.map(record => ({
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
