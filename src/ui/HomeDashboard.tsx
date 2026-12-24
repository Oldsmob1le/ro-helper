import type { ReactNode } from 'react';

interface HomeDashboardProps {
  favorites: ReactNode;
  favoriteCount: number;
  recent: ReactNode;
  recentCount: number;
  popular: ReactNode;
  popularCount: number;
  onClearRecent: () => void;
}

/** Personal documents stay first; server-wide suggestions occupy the secondary column. */
export function HomeDashboard(props: HomeDashboardProps) {
  return (
    <div className={props.popularCount > 0 ? 'home-dashboard' : 'home-dashboard home-dashboard--single'}>
      <div className="home-dashboard__personal">
        <section className="home-dashboard__section" aria-labelledby="home-favorites">
          <div className="home-dashboard__heading">
            <h2 id="home-favorites">Избранное</h2>
            <span className="home-dashboard__count" aria-hidden="true">{props.favoriteCount}</span>
          </div>
          {props.favoriteCount ? (
            <div
              className={props.favoriteCount > 4 ? 'list list--tiles list--tiles--three' : 'list list--tiles'}
              role="list"
              aria-label="Избранное"
            >
              {props.favorites}
            </div>
          ) : (
            <p className="home-dashboard__empty">Добавьте нужные статьи в избранное — кнопка «В избранное» или «+» рядом со статьёй.</p>
          )}
        </section>
      </div>
      {props.popularCount > 0 && (
        <aside className="home-dashboard__secondary" aria-label="На сервере">
          <section className="home-dashboard__section" aria-labelledby="home-popular">
            <div className="home-dashboard__heading"><h2 id="home-popular">Популярное у игроков</h2></div>
            <div className="list" role="list" aria-label="Популярное у игроков">{props.popular}</div>
          </section>
        </aside>
      )}
    </div>
  );
}
