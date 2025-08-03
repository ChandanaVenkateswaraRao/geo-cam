import React, { useRef, useState, useEffect } from 'react';

const Camera = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [coords, setCoords] = useState({ lat: '', lon: '' });
  const [address, setAddress] = useState('');
  const [timestamp, setTimestamp] = useState('');
  const [locationError, setLocationError] = useState('');
  const [mapUrl, setMapUrl] = useState('');
  const [photoTaken, setPhotoTaken] = useState(false);

  useEffect(() => {
    
    navigator.mediaDevices.getUserMedia({ video: true })
      .then((stream) => {
        videoRef.current.srcObject = stream;
      })
      .catch((err) => {
        console.error("Webcam error:", err);
      });

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude.toFixed(6);
          const lon = pos.coords.longitude.toFixed(6);
          setCoords({ lat, lon });

          fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`)
            .then(res => res.json())
            .then(data => setAddress(data.display_name))
            .catch(() => setAddress("Failed to fetch address."));

          const now = new Date();
          setTimestamp(now.toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            dateStyle: 'short',
            timeStyle: 'short',
          }));

          const map = `https://staticmap.openstreetmap.de/staticmap.php?center=${lat},${lon}&zoom=15&size=600x300&markers=${lat},${lon},red-pushpin`;
          setMapUrl(map);
        },
        (err) => {
          setLocationError("Geolocation failed: " + err.message);
        }
      );
    } else {
      setLocationError("Geolocation not supported.");
    }
  }, []);

  const wrapText = (ctx, text, x, y, maxWidth, lineHeight) => {
    const words = text.split(' ');
    let line = '';
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = ctx.measureText(testLine);
      const testWidth = metrics.width;
      if (testWidth > maxWidth && n > 0) {
        ctx.fillText(line, x, y);
        line = words[n] + ' ';
        y += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, y);
    return y + lineHeight;
  };

  const capturePhoto = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const video = videoRef.current;

    ctx.drawImage(video, 0, 0, 640, 480);

    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(0, 380, 640, 100);

    ctx.fillStyle = "white";
    ctx.font = "16px Poppins";
    let startY = 400;
    const lineHeight = 20;

    const newY = wrapText(ctx, `📍 ${address}`, 10, startY, 600, lineHeight);
    ctx.fillText(`Lat: ${coords.lat}°, Lon: ${coords.lon}°`, 10, newY);
    ctx.fillText(`🕒 ${timestamp}`, 10, newY + lineHeight);

    setPhotoTaken(true);
  };

  const downloadPhoto = () => {
    const link = document.createElement('a');
    link.download = `captured-photo-${Date.now()}.png`;
    link.href = canvasRef.current.toDataURL();
    link.click();
  };

  return (
    <div style={{ fontFamily: 'Poppins, sans-serif', padding: '20px' }}>
      <h2>GeoCam 📸</h2>

      <video ref={videoRef} autoPlay width="640" height="480" style={{ borderRadius: '10px' }}></video>
      <br />
      <button onClick={capturePhoto} style={{ marginTop: '10px', padding: '10px' }}>Capture Photo</button>

      <canvas ref={canvasRef} width="640" height="480" style={{ marginTop: "15px", display: photoTaken ? 'block' : 'none' }}></canvas>

      {photoTaken && (
        <button onClick={downloadPhoto} style={{ marginTop: '10px', padding: '10px' }}>Download Photo</button>
      )}

      <div style={{ marginTop: "20px", maxWidth: "640px" }}>
        <h3>📍 Your Location Details</h3>
        {coords.lat && address ? (
          <>
            <p><strong>Address:</strong> {address}</p>
            <p><strong>Coordinates:</strong> {coords.lat}, {coords.lon}</p>
            <p><strong>Time:</strong> {timestamp}</p>
          </>
        ) : locationError ? (
          <p style={{ color: "red" }}>{locationError}</p>
        ) : (
          <p>Fetching location and address...</p>
        )}
        {mapUrl && (
          <>
            <h4>🗺️ Static Map</h4>
            <img src={mapUrl} alt="Static map" style={{ width: "100%", borderRadius: '8px', boxShadow: '0 0 8px rgba(0,0,0,0.2)' }} />
          </>
        )}
      </div>
    </div>
  );
};

export default Camera;
