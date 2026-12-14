import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { Loading } from "../../components/common/Loading";
import {
  ErrorMessage,
  errorMessage,
} from "../../components/common/ErrorMessage";
import {
  createCollection,
  deleteCollection,
  getCollections,
} from "../../services/phase5Service";
import "./collections.css";

export function CollectionsPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const collections = useQuery({
    queryKey: ["collections"],
    queryFn: getCollections,
  });

  const createMutation = useMutation({
    mutationFn: () => createCollection({ name, description }),
    onSuccess: () => {
      setName("");
      setDescription("");
      setError("");
      queryClient.invalidateQueries({ queryKey: ["collections"] });
    },
    onError: (requestError) => setError(errorMessage(requestError)),
  });

  const deleteMutation = useMutation({
    mutationFn: (collectionId: number) => deleteCollection(collectionId),
    onSuccess: () => {
      setError("");
      queryClient.invalidateQueries({ queryKey: ["collections"] });
    },
    onError: (requestError) => setError(errorMessage(requestError)),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!name.trim()) {
      setError("Collection name is required.");
      return;
    }
    createMutation.mutate();
  }

  return (
    <section className="page-width collections-page">
      <div className="collections-page__heading">
        <div>
          <p className="eyebrow">CineTrack / Collections</p>
          <h1 className="display-type">Your private collections.</h1>
        </div>
      </div>

      <form className="collection-create" onSubmit={submit}>
        <Input
          id="collection-name"
          name="name"
          label="Collection name"
          maxLength={120}
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <label className="collection-field">
          <span>Description</span>
          <textarea
            maxLength={2000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Optional notes for this collection"
          />
        </label>
        <ErrorMessage message={error} />
        <Button type="submit" disabled={createMutation.isPending}>
          {createMutation.isPending ? "Creating..." : "Create collection"}
        </Button>
      </form>

      {collections.isPending && <Loading label="Loading collections" />}
      {collections.isError && (
        <ErrorMessage message={errorMessage(collections.error)} />
      )}
      {collections.data?.results.length === 0 && (
        <div className="collections-empty">
          <h2 className="display-type">No collections yet.</h2>
          <p>Create a private collection to begin grouping titles.</p>
        </div>
      )}

      {collections.data && collections.data.results.length > 0 && (
        <div className="collections-grid">
          {collections.data.results.map((collection) => (
            <article className="collection-card" key={collection.id}>
              <Link to={`/collections/${collection.id}`}>
                <p className="eyebrow">Collection</p>
                <h2 className="display-type">{collection.name}</h2>
                {collection.description && (
                  <p className="collection-card__description">
                    {collection.description}
                  </p>
                )}
                <p className="collection-card__count">
                  {collection.item_count}{" "}
                  {collection.item_count === 1 ? "title" : "titles"}
                </p>
              </Link>
              <button
                type="button"
                onClick={() => deleteMutation.mutate(collection.id)}
              >
                Delete
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
