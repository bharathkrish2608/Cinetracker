import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  deleteUserReview,
  getUserReview,
  saveUserReview,
  updateUserReview,
} from "../../services/phase5Service";
import type { Phase5MediaType } from "../../types/phase5";
import { ErrorMessage, errorMessage } from "../common/ErrorMessage";
import "./phase5.css";

export function TitleRatingControl({
  mediaType,
  tmdbId,
}: {
  mediaType: Phase5MediaType;
  tmdbId: number;
}) {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [error, setError] = useState("");

  const reviewQuery = useQuery({
    queryKey: ["user-review", mediaType, tmdbId],
    queryFn: () => getUserReview(mediaType, tmdbId),
    enabled: Boolean(user),
  });

  const existing = reviewQuery.data?.results[0] ?? null;

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (existing) {
        return updateUserReview(existing.id, {
          rating: rating ? Number(rating) : null,
          review_text: reviewText,
        });
      }
      return saveUserReview({
        media_type: mediaType,
        tmdb_id: tmdbId,
        rating: rating ? Number(rating) : null,
        review_text: reviewText,
      });
    },
    onSuccess: (result) => {
      setError("");
      setRating(result.review.rating ? String(result.review.rating) : "");
      setReviewText(result.review.review_text);
      queryClient.invalidateQueries({
        queryKey: ["user-review", mediaType, tmdbId],
      });
    },
    onError: (requestError) => setError(errorMessage(requestError)),
  });

  const deleteMutation = useMutation({
    mutationFn: () => {
      if (!existing) throw new Error("No review selected.");
      return deleteUserReview(existing.id);
    },
    onSuccess: () => {
      setError("");
      setRating("");
      setReviewText("");
      queryClient.invalidateQueries({
        queryKey: ["user-review", mediaType, tmdbId],
      });
    },
    onError: (requestError) => setError(errorMessage(requestError)),
  });

  if (isLoading) return null;

  if (!user) {
    return (
      <button
        type="button"
        className="phase5-signin"
        onClick={() =>
          navigate("/login", {
            replace: false,
            state: { from: location.pathname },
          })
        }
      >
        Sign in to rate or review
      </button>
    );
  }

  const currentRating =
    rating || (existing?.rating ? String(existing.rating) : "");
  const currentReview = reviewText || existing?.review_text || "";

  return (
    <section
      className="title-rating-control"
      aria-label="Your rating and review"
    >
      <div className="title-rating-control__row">
        <label htmlFor={`rating-${mediaType}-${tmdbId}`}>Your rating</label>
        <select
          id={`rating-${mediaType}-${tmdbId}`}
          value={currentRating}
          onChange={(event) => setRating(event.target.value)}
          disabled={saveMutation.isPending}
        >
          <option value="">Not rated</option>
          {Array.from({ length: 10 }, (_, index) => index + 1).map((value) => (
            <option value={String(value)} key={value}>
              {value}/10
            </option>
          ))}
        </select>
      </div>
      <label
        className="title-rating-control__review"
        htmlFor={`review-${mediaType}-${tmdbId}`}
      >
        <span>Personal review</span>
        <textarea
          id={`review-${mediaType}-${tmdbId}`}
          maxLength={5000}
          value={currentReview}
          onChange={(event) => setReviewText(event.target.value)}
          placeholder="Write a few private thoughts"
        />
      </label>
      <div className="title-rating-control__actions">
        <button
          type="button"
          disabled={saveMutation.isPending}
          onClick={() => saveMutation.mutate()}
        >
          {saveMutation.isPending ? "Saving..." : existing ? "Update" : "Save"}
        </button>
        {existing && (
          <button
            type="button"
            className="phase5-delete"
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate()}
          >
            Delete
          </button>
        )}
      </div>
      <ErrorMessage message={error} />
    </section>
  );
}
