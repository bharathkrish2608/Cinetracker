import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ErrorMessage, errorMessage } from "../common/ErrorMessage";
import { Loading } from "../common/Loading";
import { getCatalogueList } from "../../services/catalogueService";
import type { CatalogueCategory, MediaType } from "../../types/catalogue";
import { PosterCard } from "./PosterCard";

export function CatalogueShelf({
  title,
  mediaType,
  category,
  seeAll,
}: {
  title: string;
  mediaType: MediaType;
  category: CatalogueCategory;
  seeAll?: string;
}) {
  const query = useQuery({
    queryKey: ["catalogue", mediaType, category, 1],
    queryFn: () => getCatalogueList(mediaType, category),
    staleTime: 60_000,
  });

  return (
    <section className="catalogue-shelf" aria-label={title}>
      <div className="catalogue-shelf__heading">
        <h2 className="display-type">{title}</h2>
        {seeAll && (
          <Link className="text-link" to={seeAll}>
            See all
          </Link>
        )}
      </div>
      {query.isPending && <Loading label={`Loading ${title.toLowerCase()}`} />}
      {query.isError && <ErrorMessage message={errorMessage(query.error)} />}
      {query.data && query.data.results.length > 0 && (
        <div className="poster-row">
          {query.data.results.map((item) => (
            <PosterCard
              key={`${mediaType}-${item.id}`}
              item={item}
              mediaType={mediaType}
            />
          ))}
        </div>
      )}
      {query.data?.results.length === 0 && (
        <p className="catalogue-empty">No titles are available right now.</p>
      )}
    </section>
  );
}
