import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router";
import { dietaryText, priceLabel } from "../components/format.js";
import { formatDate } from "../components/detailFormat.js";
import ErrorState from "../components/ErrorState.jsx";
import HoursTable from "../components/HoursTable.jsx";
import MenuGallery from "../components/MenuGallery.jsx";
import RatingPill from "../components/RatingPill.jsx";
import WalkPill from "../components/WalkPill.jsx";
import { HeartIcon, StarIcon } from "../components/icons.jsx";
import { useSaved } from "../hooks/useSaved.js";
import { getRestaurant, imageUrl } from "../lib/queries.js";
import "../styles/index.css";
import "./RestaurantDetail.css";

const SOCIALS = [
  ["instagram", "Instagram", InstagramIcon],
  ["threads", "Threads", ThreadsIcon],
  ["facebook", "Facebook", FacebookIcon],
  ["tiktok", "TikTok", TikTokIcon],
];

/** A stored link that is safe to render: only absolute http(s) addresses pass. */
function httpUrl(value) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}

function BackIcon() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round">
      <path d="M15 5 8 12l7 7" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="36"
      height="36"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round">
      <path d="M12 21s6.5-6.1 6.5-11a6.5 6.5 0 1 0-13 0C5.5 14.9 12 21 12 21Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function MapsIcon() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="20"
      height="20"
      viewBox="0 0 24 24">
      <path
        d="M12 2.5c-3.8 0-6.9 3-6.9 6.8 0 5 6.9 12.2 6.9 12.2s6.9-7.2 6.9-12.2c0-3.8-3.1-6.8-6.9-6.8Z"
        fill="#EA4335"
      />
      <circle cx="12" cy="9.3" r="2.6" fill="#FFFFFF" />
    </svg>
  );
}

function WazeIcon() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#33CCFF"
      strokeWidth="2.2"
      strokeLinecap="round">
      <path d="M4 13a8 8 0 0 1 16 0v2.2a3.3 3.3 0 0 1-3.3 3.3H8.6" />
      <circle cx="9" cy="13" r="1.2" fill="#33CCFF" stroke="none" />
      <circle cx="15" cy="13" r="1.2" fill="#33CCFF" stroke="none" />
      <path d="M9 16.4c1.8 1.3 4.2 1.3 6 0" />
    </svg>
  );
}

function InstagramIcon({ className = "" }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={className}
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8">
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17" cy="7" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ThreadsIcon({ className = "" }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={className}
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round">
      <circle cx="12" cy="12" r="3.4" />
      <path d="M15.4 12v1.3a2.6 2.6 0 0 0 4.4-1.9A7.8 7.8 0 1 0 16 19.3" />
    </svg>
  );
}

function FacebookIcon({ className = "" }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={className}
      width="16"
      height="16"
      viewBox="0 0 24 24">
      <path
        d="M13.5 21v-7h2.4l.4-2.8h-2.8V9.4c0-.8.3-1.4 1.5-1.4h1.4V5.5c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v1.9H8v2.8h2.5v7h3Z"
        fill="currentColor"
      />
    </svg>
  );
}

function TikTokIcon({ className = "" }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={className}
      width="16"
      height="16"
      viewBox="0 0 24 24">
      <path
        d="M15.2 3c.4 2.5 1.9 4 4.3 4.2v2.9c-1.6 0-3-.5-4.3-1.4v6.4a5.3 5.3 0 1 1-5.3-5.3c.3 0 .6 0 .9.1v3a2.3 2.3 0 1 0 1.6 2.2V3h2.8Z"
        fill="currentColor"
      />
    </svg>
  );
}

function Stars({ rating }) {
  return (
    <span
      className="detail-review__stars"
      role="img"
      aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <StarIcon
          key={star}
          size={12}
          className={`detail-review__star${star > rating ? " detail-review__star--empty" : ""}`}
        />
      ))}
    </span>
  );
}

function Unavailable() {
  return (
    <main className="detail-state">
      <h1 className="detail-state__title">This place isn&apos;t available.</h1>
      <Link className="detail-state__link" to="/">
        Go to Home
      </Link>
    </main>
  );
}

function Loading() {
  return (
    <main className="restaurant-detail restaurant-detail--loading">
      <div
        className="detail-skeleton"
        role="status"
        aria-label="Loading restaurant">
        <div className="detail-skeleton__hero" aria-hidden="true" />
        <div className="detail-skeleton__body" aria-hidden="true">
          <div className="detail-skeleton__line detail-skeleton__line--title" />
          <div className="detail-skeleton__line detail-skeleton__line--short" />
          <div className="detail-skeleton__line" />
          <div className="detail-skeleton__line" />
          <div className="detail-skeleton__block" />
        </div>
      </div>
    </main>
  );
}

/** One restaurant. `now` is injectable so the open status can be checked at a fixed time. */
export default function RestaurantDetail({ now: fixedNow }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isSaved, toggle } = useSaved();
  const [failedCover, setFailedCover] = useState(null);
  const [tickerNow, setTickerNow] = useState(() => new Date());

  const numericId = useMemo(() => {
    if (typeof id !== "string" || !/^\d+$/.test(id)) return null;
    const value = Number(id);
    return Number.isSafeInteger(value) ? value : null;
  }, [id]);

  // A tab left open should not keep showing yesterday's open status.
  useEffect(() => {
    if (fixedNow || numericId === null) return undefined;
    const timer = setInterval(() => setTickerNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, [fixedNow, numericId]);

  const now = fixedNow ?? tickerNow;

  const {
    data: restaurant,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["restaurant", numericId],
    queryFn: () => getRestaurant(numericId),
    enabled: numericId !== null,
  });

  const goBack = useCallback(() => {
    const index = window.history.state?.idx;
    if (typeof index === "number" && index > 0) navigate(-1);
    else navigate("/", { replace: true });
  }, [navigate]);

  if (numericId === null || (!isPending && !isError && !restaurant))
    return <Unavailable />;
  if (isPending) return <Loading />;
  if (isError) {
    return (
      <main className="detail-state">
        <ErrorState message="Something went wrong." onRetry={() => refetch()} />
      </main>
    );
  }

  const stats = restaurant.stats ?? { review_count: 0, rating_avg: null };
  const latestReviews = restaurant.latest_reviews ?? [];
  const menuImages = restaurant.menu_images ?? [];
  const hours = restaurant.opening_hours ?? [];
  const foodTypes = (restaurant.food_types ?? [])
    .map((foodType) => foodType.name)
    .join(" • ");
  const locationName = restaurant.location?.name;
  const price = priceLabel(restaurant.price_level);
  const dietary = dietaryText(restaurant);
  const saved = isSaved(restaurant.id);

  const coverSrc = imageUrl(restaurant.cover_image_path);
  const coverPlaceholder =
    !coverSrc || failedCover === restaurant.cover_image_path;

  const hasCoords =
    Number.isFinite(restaurant.lat) && Number.isFinite(restaurant.lng);
  const mapsHref =
    httpUrl(restaurant.maps_url) ??
    (hasCoords
      ? `https://www.google.com/maps/search/?api=1&query=${restaurant.lat},${restaurant.lng}`
      : null);
  const wazeHref = hasCoords
    ? `https://waze.com/ul?ll=${restaurant.lat},${restaurant.lng}&navigate=yes`
    : null;
  const socials = SOCIALS.map(([key, label, Icon]) => ({
    key,
    label,
    Icon,
    href: httpUrl(restaurant.social_links?.[key]),
  })).filter((social) => social.href);
  const verified = formatDate(restaurant.last_verified);

  return (
    <div className="restaurant-detail">
      <main className="restaurant-detail__main">
        <section className="detail-hero" data-block="hero">
          {coverPlaceholder ? (
            <div className="detail-hero__placeholder" aria-hidden="true" />
          ) : (
            <img
              className="detail-hero__image"
              src={coverSrc}
              alt=""
              onError={() => setFailedCover(restaurant.cover_image_path)}
            />
          )}
          <div className="detail-hero__fade" aria-hidden="true" />

          <button
            type="button"
            className="detail-hero__button detail-hero__button--back"
            aria-label="Back"
            onClick={goBack}>
            <span className="detail-hero__button-visual">
              <BackIcon />
            </span>
          </button>

          <button
            type="button"
            className="detail-hero__button detail-hero__button--save"
            aria-label={saved ? "Remove from saved" : "Save"}
            aria-pressed={saved}
            onClick={() => toggle(restaurant.id)}>
            <span className="detail-hero__button-visual">
              <HeartIcon
                className={`detail-save__icon${saved ? " detail-save__icon--filled" : ""}`}
              />
            </span>
          </button>
        </section>

        <section className="detail-identity" data-block="identity">
          <div className="detail-identity__top">
            <h1 className="detail-identity__title">{restaurant.name}</h1>
            <div className="detail-identity__pills">
              <RatingPill
                rating={stats.rating_avg}
                reviewCount={stats.review_count}
              />
              <WalkPill minutes={restaurant.walking_minutes} />
            </div>
          </div>

          <div className="detail-identity__details">
            {price && <p className="detail-identity__price">{price}</p>}
            {(foodTypes || dietary) && (
              <div className="detail-identity__meta">
                {dietary && (
                  <p className="detail-identity__dietary">{dietary}</p>
                )}
                {foodTypes && (
                  <p className="detail-identity__food-types">{foodTypes}</p>
                )}
              </div>
            )}
          </div>
        </section>

        <section className="detail-logistics" data-block="logistics">
          {(locationName || restaurant.address || mapsHref || wazeHref) && (
            <div className="detail-location">
              <div className="detail-location__text">
                {(locationName || restaurant.address) && (
                  <span className="detail-location__pin" aria-hidden="true">
                    <PinIcon />
                  </span>
                )}
                <div className="detail-location__lines">
                  {locationName && (
                    <span className="detail-location__name">
                      {locationName}
                    </span>
                  )}
                  {restaurant.address && (
                    <span className="detail-location__address">
                      {restaurant.address}
                    </span>
                  )}
                </div>
              </div>

              {(mapsHref || wazeHref) && (
                <div className="detail-location__buttons">
                  {mapsHref && (
                    <a
                      className="detail-map"
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Google Maps">
                      <span className="detail-map__visual">
                        <MapsIcon />
                      </span>
                    </a>
                  )}
                  {wazeHref && (
                    <a
                      className="detail-map"
                      href={wazeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Waze">
                      <span className="detail-map__visual">
                        <WazeIcon />
                      </span>
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          {hours.length > 0 ? (
            <HoursTable hours={hours} now={now} />
          ) : (
            <div className="detail-hours-empty">
              <span className="detail-hours-empty__label">Operating Hours</span>
              <span className="detail-hours-empty__status">
                Hours not available
              </span>
            </div>
          )}
        </section>

        {menuImages.length > 0 && (
          <section className="detail-block" data-block="menu">
            <h2 className="detail-block__title">Menu</h2>
            <MenuGallery images={menuImages} name={restaurant.name} />
          </section>
        )}

        <section className="detail-block" data-block="reviews">
          <div className="detail-block__head">
            <h2 className="detail-block__title">Reviews</h2>
            <Link
              className="detail-reviews__see-more"
              to={`/restaurant/${restaurant.id}/reviews`}
              aria-label="See more... reviews">
              see more...
            </Link>
          </div>

          {latestReviews.length > 0 ? (
            <ul
              className="detail-reviews__list"
              aria-label="Latest reviews"
              tabIndex={0}>
              {latestReviews.map((review) => (
                <li className="detail-review" key={review.id}>
                  <div className="detail-review__top">
                    <span className="detail-review__name">
                      {review.username || "Anonymous"}
                    </span>
                    <Stars rating={review.rating} />
                  </div>
                  {review.body && (
                    <p className="detail-review__body">{review.body}</p>
                  )}
                  <div className="detail-review__footer">
                    <time
                      className="detail-review__date"
                      dateTime={review.created_at}>
                      {formatDate(review.created_at)}
                    </time>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="detail-reviews__empty">No reviews yet</p>
          )}
        </section>

        {socials.length > 0 && (
          <section className="detail-block" data-block="socials">
            <h2 className="detail-block__title">Socials</h2>
            <ul className="detail-socials">
              {socials.map(({ key, label, Icon, href }) => (
                <li className="detail-socials__item" key={key}>
                  <a
                    className="detail-social"
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer">
                    <Icon className="detail-social__icon" />
                    <span>{label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {verified && (
          <p className="detail-verified" data-block="verified">
            Info checked {verified}
          </p>
        )}
      </main>
    </div>
  );
}
