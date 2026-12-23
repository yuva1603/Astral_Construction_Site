import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchProjects } from '../store/projectSlice';
import { fetchRates } from '../store/liveSlice';
import { STARTER_PROJECTS } from '../data/site';
import Page from '../Components/ui/Page';
import EnquiryForm from '../Components/ui/EnquiryForm';
import TowerStory from '../Components/home/TowerStory';
import ProjectRail from '../Components/home/ProjectRail';
import Elevation from '../Components/home/Elevation';

const CRORE = 10000000;

export const Home = () => {
  const dispatch = useDispatch();
  const projects = useSelector((state) => state.projects.items);
  const latest = useSelector((state) => state.live.rates.at(-1));

  useEffect(() => { dispatch(fetchProjects()); dispatch(fetchRates()); }, [dispatch]);

  return (
    <Page title="Sea-view homes in Chennai" description="Explore a 41-floor Chennai tower in 3D with live weather, live floor holds and today's exchange rate. A portfolio demo.">
      <TowerStory />
      <ProjectRail projects={projects.length ? projects : STARTER_PROJECTS} />
      <Elevation />
      {latest && (
        <section className="band">
          <div className="wrap grid gap-8 lg:grid-cols-[1.7fr_1fr] lg:items-end">
            <h2 className="display d-xl">₹1 crore is <span className="text-rust figures">${Math.round(CRORE / latest.inr).toLocaleString('en-US')}</span> at today&apos;s rate</h2>
            <div className="grid gap-5 justify-items-start">
              <p className="lead text-mute">One US dollar buys ₹{latest.inr.toFixed(2)}. If you are buying from abroad, see how the rate has moved over the last year and what your budget covers.</p>
              <Link to="/nri" className="btn">Work out your budget</Link>
            </div>
          </div>
        </section>
      )}
      <section className="band border-t border-line">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.2fr]">
          <div className="grid gap-5 content-start">
            <h2 className="display d-lg">Come and stand on the balcony</h2>
            <p className="lead text-mute">Tell us which home you like and when you are free. We will arrange a visit.</p>
          </div>
          <EnquiryForm topic="Site visit" button="Request a visit" />
        </div>
      </section>
    </Page>
  );
};

export default Home;
