'use client';

import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import styles from './Map.module.css';

export default function Map({ sites }) {
    const mapContainer = useRef(null);
    const map = useRef(null);
    const [selectedSite, setSelectedSite] = useState(null);

    useEffect(() => {
        if (map.current) return;

        map.current = new maplibregl.Map({
            container: mapContainer.current,
            style: 'https://tiles.openfreemap.org/styles/liberty',
            center: [0, 20],
            zoom: 2,
            attributionControl: false,
        });

        map.current.addControl(new maplibregl.NavigationControl(), 'top-right');
        map.current.addControl(new maplibregl.AttributionControl({
            customAttribution: '<a href="https://whc.unesco.org/en/list/" target="_blank">UNESCO</a> | <a href="https://maplibre.org/" target="_blank">MapLibre</a>',
            compact: true,
        }), 'bottom-right');

        map.current.on('load', () => {
            // Add a new source from our GeoJSON data and
            // set the 'cluster' option to true. GL-JS will
            // add the point_count property to your source data.
            map.current.addSource('sites', {
                type: 'geojson',
                data: {
                    type: 'FeatureCollection',
                    features: sites.map(site => ({
                        type: 'Feature',
                        properties: { ...site },
                        geometry: {
                            type: 'Point',
                            coordinates: [site.coordinates.lon, site.coordinates.lat]
                        }
                    }))
                },
                cluster: true,
                clusterMaxZoom: 14, // Max zoom to cluster points on
                clusterRadius: 50 // Radius of each cluster when clustering points (defaults to 50)
            });

            map.current.addLayer({
                id: 'clusters',
                type: 'circle',
                source: 'sites',
                filter: ['has', 'point_count'],
                paint: {
                    // Use step expressions (https://maplibre.org/maplibre-style-spec/#expressions-step)
                    // with three steps to implement three types of circles:
                    //   * Blue, 20px circles when point count is less than 100
                    //   * Yellow, 30px circles when point count is between 100 and 750
                    //   * Pink, 40px circles when point count is greater than or equal to 750
                    'circle-color': [
                        'step',
                        ['get', 'point_count'],
                        '#51bbd6',
                        100,
                        '#f1f075',
                        750,
                        '#f28cb1'
                    ],
                    'circle-radius': [
                        'step',
                        ['get', 'point_count'],
                        20,
                        100,
                        30,
                        750,
                        40
                    ]
                }
            });

            map.current.addLayer({
                id: 'cluster-count',
                type: 'symbol',
                source: 'sites',
                filter: ['has', 'point_count'],
                layout: {
                    'text-field': '{point_count_abbreviated}',
                    'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
                    'text-size': 12
                }
            });

            map.current.addLayer({
                id: 'unclustered-point',
                type: 'circle',
                source: 'sites',
                filter: ['!', ['has', 'point_count']],
                paint: {
                    'circle-color': [
                        'match',
                        ['get', 'category'],
                        'Natural', '#4caf50',
                        'Mixed', '#ff9800',
                        '#e91e63' // Cultural (default)
                    ],
                    'circle-radius': 8,
                    'circle-stroke-width': 2,
                    'circle-stroke-color': '#fff'
                }
            });

            // inspect a cluster on click
            map.current.on('click', 'clusters', async (e) => {
                const features = map.current.queryRenderedFeatures(e.point, {
                    layers: ['clusters']
                });
                const clusterId = features[0].properties.cluster_id;
                const zoom = await map.current.getSource('sites').getClusterExpansionZoom(clusterId);
                map.current.easeTo({
                    center: features[0].geometry.coordinates,
                    zoom: zoom
                });
            });

            // When a click event occurs on a feature in
            // the unclustered-point layer, open a popup at
            // the location of the feature, with
            // description HTML from its properties.
            map.current.on('click', 'unclustered-point', (e) => {
                const coordinates = e.features[0].geometry.coordinates.slice();
                const site = e.features[0].properties;

                // Ensure that if the map is zoomed out such that
                // multiple copies of the feature are visible, the
                // popup appears over the copy being pointed to.
                while (Math.abs(e.lngLat.lng - coordinates[0]) > 180) {
                    coordinates[0] += e.lngLat.lng > coordinates[0] ? 360 : -360;
                }

                // Parse images string back to array if needed because GeoJSON properties flatten arrays sometimes or just to be safe
                let images = [];
                if (typeof site.images === 'string') {
                    // It might come back as a string representation of array or just comma separated if we didn't serialize it well?
                    // Actually maplibre properties handle arrays but let's be careful.
                    // Wait, we passed array in properties. MapLibre might serialize it?
                    // Let's assume it's fine or check.
                    // Actually, complex objects in properties might be stringified or not supported fully in all versions.
                    // But for now let's assume it works or we might need to JSON.parse if it comes back as string.
                    try {
                        images = JSON.parse(site.images);
                    } catch (e) {
                        images = site.images.split(','); // Fallback
                    }
                } else if (Array.isArray(site.images)) {
                    images = site.images;
                }

                // Prepare images for display
                const mainImage = site.image || (images && images.length > 0 ? images[0] : null);
                const galleryImages = images ? images : [];

                setSelectedSite({
                    ...site,
                    mainImage,
                    galleryImages
                });

                // Calculate offset for mobile to keep marker visible above popup
                let offset = [0, 0];
                if (window.innerWidth < 768) {
                    // Shift map center down by 25% of screen height to make room for bottom popup
                    offset = [0, -window.innerHeight * 0.25];
                }

                map.current.flyTo({
                    center: coordinates,
                    zoom: 8,
                    offset: offset,
                    essential: true
                });
            });

            map.current.on('mouseenter', 'clusters', () => {
                map.current.getCanvas().style.cursor = 'pointer';
            });
            map.current.on('mouseleave', 'clusters', () => {
                map.current.getCanvas().style.cursor = '';
            });
            map.current.on('mouseenter', 'unclustered-point', () => {
                map.current.getCanvas().style.cursor = 'pointer';
            });
            map.current.on('mouseleave', 'unclustered-point', () => {
                map.current.getCanvas().style.cursor = '';
            });
        });

    }, [sites]);

    return (
        <div className={styles.container}>
            <div ref={mapContainer} className={styles.map} />

            {selectedSite && (
                <div className={styles.popup}>
                    <button className={styles.closeBtn} onClick={() => setSelectedSite(null)}>×</button>

                    <div className={styles.popupContent}>
                        {selectedSite.mainImage && (
                            <img src={selectedSite.mainImage} alt={selectedSite.name} className={styles.mainImage} />
                        )}

                        {selectedSite.galleryImages && selectedSite.galleryImages.length > 1 && (
                            <div className={styles.gallery}>
                                {selectedSite.galleryImages.map((img, index) => (
                                    <img
                                        key={index}
                                        src={img}
                                        alt={`${selectedSite.name} ${index + 1}`}
                                        className={styles.galleryImage}
                                        onClick={() => setSelectedSite(prev => ({ ...prev, mainImage: img }))}
                                    />
                                ))}
                            </div>
                        )}

                        <h2 className={styles.title} dangerouslySetInnerHTML={{ __html: selectedSite.name }} />
                        <div className={styles.meta}>
                            <span className={styles.badge}>{selectedSite.category}</span>
                            <span className={styles.date}>{selectedSite.date}</span>
                        </div>
                        <p className={styles.description}>{selectedSite.description}</p>
                    </div>
                </div>
            )}
        </div>
    );
}
