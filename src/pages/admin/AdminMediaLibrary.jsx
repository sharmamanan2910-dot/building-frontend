import "./AdminMediaLibrary.css";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  getUploadedImages,
  deleteUploadedImage,
} from "../../services/api";

function getImageList(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.images)) return response.images;
  if (Array.isArray(response?.assets)) return response.assets;
  if (Array.isArray(response?.data?.images)) {
    return response.data.images;
  }
  if (Array.isArray(response?.data?.assets)) {
    return response.data.assets;
  }
  if (Array.isArray(response?.data)) return response.data;

  return [];
}

function getImageUrl(image) {
  return (
    image.secure_url ||
    image.secureUrl ||
    image.url ||
    image.imageUrl ||
    ""
  );
}

function getPublicId(image) {
  return (
    image.publicId ||
    image.public_id ||
    image.fileName ||
    ""
  );
}

function AdminMediaLibrary() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deletingId, setDeletingId] = useState("");

  const loadImages = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getUploadedImages();
      setImages(getImageList(response));
    } catch (err) {
      setError(
        err.message || "Unable to load images from Cloudinary."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadImages();
  }, [loadImages]);

  const handleDelete = async (image) => {
    const publicId = getPublicId(image);

    if (!publicId) {
      setError("Image public ID was not found.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this image from Cloudinary?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(publicId);
      setError("");
      setMessage("");

      await deleteUploadedImage(publicId);

      setMessage("Image deleted successfully.");
      await loadImages();
    } catch (err) {
      setError(err.message || "Unable to delete image.");
    } finally {
      setDeletingId("");
    }
  };

  return (
    <div className="media-library-page">
      <header className="media-library-header">
        <div>
          <h1>Sharma Developers</h1>
          <p>Cloudinary Media Library</p>
        </div>

        <Link
          to="/admin/dashboard"
          className="media-back-button"
        >
          ← Back to Dashboard
        </Link>
      </header>

      <main className="media-library-content">
        <div className="media-title-section">
          <div>
            <span className="media-eyebrow">
              ADMINISTRATION
            </span>

            <h2>Media Library</h2>

            <p>
              Manage your property images stored in Cloudinary.
            </p>
          </div>

          <button
            type="button"
            className="media-refresh-button"
            onClick={loadImages}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "↻ Refresh"}
          </button>
        </div>

        <div className="media-summary-card">
          <div className="media-summary-icon">▧</div>

          <div>
            <span>Total Uploaded Images</span>
            <h3>{images.length}</h3>
          </div>
        </div>

        {message && (
          <div className="media-success-message">
            {message}
          </div>
        )}

        {error && (
          <div className="media-error-message">
            {error}
          </div>
        )}

        <section className="media-gallery-section">
          <div className="media-gallery-heading">
            <h3>Your Uploaded Images</h3>
            <span>{images.length} images</span>
          </div>

          {loading ? (
            <div className="media-state">
              <p>Loading your Cloudinary images...</p>
            </div>
          ) : images.length === 0 ? (
            <div className="media-state">
              <div className="media-empty-icon">▧</div>
              <h3>No images found</h3>
              <p>
                Upload property images from the Add or Edit
                Project section in your admin dashboard.
              </p>
            </div>
          ) : (
            <div className="media-image-grid">
              {images.map((image, index) => {
                const imageUrl = getImageUrl(image);
                const publicId = getPublicId(image);
                const isDeleting = deletingId === publicId;

                return (
                  <article
                    className="media-image-card"
                    key={publicId || imageUrl || index}
                  >
                    <div className="media-image-wrapper">
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={`Uploaded property ${index + 1}`}
                          loading="lazy"
                        />
                      ) : (
                        <div className="media-no-preview">
                          Preview unavailable
                        </div>
                      )}
                    </div>

                    <div className="media-image-details">
                      <p
                        className="media-image-name"
                        title={publicId}
                      >
                        {publicId || `Image ${index + 1}`}
                      </p>

                      <button
                        type="button"
                        className="media-delete-button"
                        onClick={() => handleDelete(image)}
                        disabled={isDeleting || !publicId}
                      >
                        {isDeleting
                          ? "Deleting..."
                          : "Delete Image"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminMediaLibrary;