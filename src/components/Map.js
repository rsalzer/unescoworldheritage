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
        });

        map.current.addControl(new maplibregl.NavigationControl(), 'top-right');

        map.current.on('load', () => {
            // Add markers
            sites.forEach(site => {
                if (!site.coordinates) return;

                // Create a container for the marker (positioned by MapLibre)
                const container = document.createElement('div');
                container.className = styles.markerContainer;

                // Create the actual visible marker (styled and animated)
                const el = document.createElement('div');
                el.className = styles.marker;

                // Color code by category
                const color = site.category === 'Natural' ? '#4caf50' :
                    site.category === 'Mixed' ? '#ff9800' : '#e91e63';
                el.style.backgroundColor = color;

                container.appendChild(el);

                container.addEventListener('click', () => {
                    setSelectedSite(site);
                    map.current.flyTo({
                        center: [site.coordinates.lon, site.coordinates.lat],
                        zoom: 8,
                        essential: true
                    });
                });

                new maplibregl.Marker({ element: container })
                    .setLngLat([site.coordinates.lon, site.coordinates.lat])
                    .addTo(map.current);
            });
        });

    }, [sites]);

    return (
        <div className={styles.container}>
            <div ref={mapContainer} className={styles.map} />

            {selectedSite && (
                <div className={styles.popup}>
                    <button className={styles.closeBtn} onClick={() => setSelectedSite(null)}>×</button>

                    {selectedSite.images && selectedSite.images.length > 0 ? (
                        <div className={styles.gallery}>
                            {selectedSite.images.slice(0, 5).map((img, index) => (
                                <img key={index} src={img} alt={`${selectedSite.name} ${index + 1}`} className={styles.galleryImage} />
                            ))}
                        </div>
                    ) : selectedSite.image ? (
                        <img src={selectedSite.image} alt={selectedSite.name} className={styles.image} />
                    ) : null}

                    <h2 className={styles.title}>{selectedSite.name}</h2>
                    <div className={styles.meta}>
                        <span className={styles.badge}>{selectedSite.category}</span>
                        <span className={styles.date}>{selectedSite.date}</span>
                    </div>
                    <p className={styles.description}>{selectedSite.description}</p>
                </div>
            )}
        </div>
    );
}
