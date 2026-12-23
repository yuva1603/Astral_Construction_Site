import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import SpotlightCard from '../reactbits/SpotlightCard';
import { STATUS_LABELS } from '../../data/site';

export const ProjectCard = ({ project, className = '' }) => (
  <SpotlightCard theme="light" spotlightColor="#ff6a2b" spotlightSize={320} className={`group h-full ${className}`} style={{ padding: 0, borderRadius: 6 }}>
    <Link to={`/project/${project.slug}`} className="flex h-full flex-col">
      <div className="relative overflow-hidden aspect-[3/2] bg-deep">
        <img src={project.heroImage} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-105" />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-5">
        <div className="flex items-start justify-between gap-4">
          <h3 className="display d-md">{project.name}</h3>
          <ArrowUpRight className="shrink-0 mt-1 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
        </div>
        <p className="text-mute">{project.location}</p>
        <p className="mt-auto pt-3 flex flex-wrap justify-between gap-x-4 font-semibold"><span>{project.price}</span><span className="text-sea">{STATUS_LABELS[project.status] || project.status}</span></p>
      </div>
    </Link>
  </SpotlightCard>
);

export default ProjectCard;
