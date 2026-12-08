import { NavLink } from 'react-router-dom';

export default function CategoryTabs({ categories }) {
  return (
    <nav className="tabs" aria-label="Categories">
      <NavLink to="/" end className="tab">
        All
      </NavLink>
      {categories.map((c) => (
        <NavLink key={c._id} to={`/category/${c._id}`} className="tab">
          <span className="dot" style={{ background: c.color }} />
          {c.name}
        </NavLink>
      ))}
    </nav>
  );
}
