import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Loading } from "../../components/common/Loading";
import {
  ErrorMessage,
  errorMessage,
} from "../../components/common/ErrorMessage";
import {
  addCollectionItem,
  getCollection,
  removeCollectionItem,
  updateCollection,
} from "../../services/phase5Service";
import type { Phase5MediaType } from "../../types/phase5";
import "./collections.css";

export function CollectionDetailPage() {
  const { id } = useParams();
  const collectionId = Number(id);
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [mediaType, setMediaType] = useState<Phase5MediaType>("MOVIE");
  const [tmdbId, setTmdbId] = useState("");
  const [error, setError] = useState("");

  const detail = useQuery({
    queryKey: ["collection-detail", collectionId],
    queryFn: () => getCollection(collectionId),
    enabled: Number.isSafeInteger(collectionId) && collectionId > 0,
  });

  useEffect(() => {
    if (detail.data?.collection) {
      setName(detail.data.collection.name);
      setDescription(detail.data.collection.description);
    }
  }, [detail.data?.collection]);

  const editMutation = useMutation({
    mutationFn: () => updateCollection(collectionId, { name, description }),
    onSuccess: () => {
      setError("");
      queryClient.invalidateQueries({
        queryKey: ["collection-detail", collectionId],
      });
      queryClient.invalidateQueries({ queryKey: ["collections"] });
    },
    onError: (requestError) => setError(errorMessage(requestError)),
  });

  const addMutation = useMutation({
    mutationFn: () =>
      addCollectionItem(collectionId, {
        media_type: mediaType,
        tmdb_id: Number(tmdbId),
      }),
    onSuccess: () => {
      setTmdbId("");
      setError("");
      queryClient.invalidateQueries({
        queryKey: ["collection-detail", collectionId],
      });
      queryClient.invalidateQueries({ queryKey: ["collections"] });
    },
    onError: (requestError) => setError(errorMessage(requestError)),
  });

  const removeMutation = useMutation({
    mutationFn: (itemId: number) => removeCollectionItem(collectionId, itemId),
    onSuccess: () => {
      setError("");
      queryClient.invalidateQueries({
        queryKey: ["collection-detail", collectionId],
      });
      queryClient.invalidateQueries({ queryKey: ["collections"] });
    },
    onError: (requestError) => setError(errorMessage(requestError)),
  });

  function submitItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!/^\d+$/.test(tmdbId) || Number(tmdbId) < 1) {
      setError("Enter a valid TMDB ID.");
      return;
    }
    addMutation.mutate();
  }

  if (!Number.isSafeInteger(collectionId) || collectionId < 1) {
    return (
      <section className="page-width collection-detail">
        <h1 className="display-type">Collection not found.</h1>
      </section>
    );
  }
  if (detail.isPending)
    return (
      <div className="page-width collection-detail">
        <Loading label="Loading collection" />
      </div>
    );
  if (detail.isError || !detail.data?.collection) {
    return (
      <section className="page-width collection-detail">
        <p className="eyebrow">CineTrack / Collections</p>
        <h1 className="display-type">Collection unavailable.</h1>
        <ErrorMessage message={errorMessage(detail.error)} />
      </section>
    );
  }

  return (
    <section className="page-width collection-detail">
      <Link className="text-link" to="/collections">
        Back to collections
      </Link>
      <div className="collection-detail__heading">
        <div>
          <p className="eyebrow">CineTrack / Collection</p>
          <h1 className="display-type">{detail.data.collection.name}</h1>
        </div>
      </div>

      <form
        className="collection-edit"
        onSubmit={(event) => {
          event.preventDefault();
          editMutation.mutate();
        }}
      >
        <Input
          id="collection-edit-name"
          name="name"
          label="Collection name"
          maxLength={120}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <label className="collection-field">
          <span>Description</span>
          <textarea
            maxLength={2000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <Button type="submit" disabled={editMutation.isPending}>
          {editMutation.isPending ? "Saving..." : "Save details"}
        </Button>
      </form>

      <form className="collection-add-item" onSubmit={submitItem}>
        <label className="collection-field">
          <span>Media</span>
          <select
            value={mediaType}
            onChange={(event) =>
              setMediaType(event.target.value as Phase5MediaType)
            }
          >
            <option value="MOVIE">Movie</option>
            <option value="TV">TV show</option>
          </select>
        </label>
        <Input
          id="collection-tmdb-id"
          name="tmdb_id"
          label="TMDB ID"
          inputMode="numeric"
          value={tmdbId}
          onChange={(event) => setTmdbId(event.target.value)}
        />
        <Button type="submit" variant="quiet" disabled={addMutation.isPending}>
          {addMutation.isPending ? "Adding..." : "Add title"}
        </Button>
      </form>

      {error && <ErrorMessage message={error} />}
      {detail.data.items.length === 0 && (
        <div className="collection-detail__empty">
          <h2 className="display-type">This collection is empty.</h2>
          <p>Add a movie or TV show by TMDB ID.</p>
        </div>
      )}

      {detail.data.items.length > 0 && (
        <div className="collection-items">
          {detail.data.items.map((item) => (
            <article className="collection-item" key={item.id}>
              {item.poster_url ? (
                <img src={item.poster_url} alt={`${item.title} poster`} />
              ) : (
                <div className="collection-item__missing">No poster</div>
              )}
              <div>
                <p className="eyebrow">
                  {item.media_type === "MOVIE" ? "Film" : "Television"}
                </p>
                <h2>{item.title}</h2>
                <Link
                  to={
                    item.media_type === "MOVIE"
                      ? `/movie/${item.tmdb_id}`
                      : `/tv/${item.tmdb_id}`
                  }
                >
                  View title
                </Link>
                <button
                  type="button"
                  onClick={() => removeMutation.mutate(item.id)}
                >
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
