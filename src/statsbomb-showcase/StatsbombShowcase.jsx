import "./StatsbombShowcase.css";

import PageHeader from "../components/PageHeader";

function StatsbombShowcase() {
  return (
    <div className="StatsbombShowcase pb-16">
      <PageHeader className="mt-4">
        <strong>Football Analytics with StatsBomb Data</strong>
      </PageHeader>

      <div className="mt-12">
        <div className="leading-6 text-justify">
          Evaluating a football team is a multi-dimensional problem: player
          quality and depth, managerial philosophy, cohesion and current form
          all play a part. This page presents a series of visualisations built
          on StatsBomb's open event data, illustrating the kinds of analysis it
          supports. The source code is available in the{" "}
          <a
            href="https://github.com/francescozonaro/statsbombplot"
            target="_blank"
            rel="noopener noreferrer"
          >
            StatsBombPlot
          </a>{" "}
          repository.
        </div>
      </div>

      <div className="section-wrapper">
        <div className="visual-title">Team Passing Network</div>
        <div className="visual-description">
          A passing network shows how players interact and how possession is
          distributed, helping to identify a team's key playmakers and overall
          playing style. The example presents both teams' networks from the EURO
          2020 Final. Edge thickness is proportional to the number of passes
          exchanged between two players, and node size to the total passes
          attempted by each player. Italy's network highlights Jorginho's
          central role in build-up, with Verratti and Barella contributing
          significantly to possession. It also shows the heavy involvement of
          the defensive line, with Bonucci and Chiellini frequently featuring in
          passing sequences.
        </div>

        <div className="visual-previews">
          <a
            href="img/statsbomb-showcase/ItalyPassingNetwork.png"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              loading="lazy"
              src="img/statsbomb-showcase/ItalyPassingNetwork.png"
              alt="Italy Passing Network"
            />
          </a>
          <a
            href="img/statsbomb-showcase/EnglandPassingNetwork.png"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              loading="lazy"
              src="img/statsbomb-showcase/EnglandPassingNetwork.png"
              alt="England Passing Network"
            />
          </a>
        </div>
      </div>

      <div className="section-wrapper">
        <div className="visual-title">Goal Breakdown</div>
        <div className="visual-description">
          The goal breakdown traces the actions and players involved in the
          build-up to a goal; a table with the details of each event accompanies
          the image. The example is Luke Shaw's goal in the EURO 2020 Final, the
          product of a well-executed team move. The sequence began with a pass
          from Raheem Sterling, followed by a dribble and a pass from Mason
          Mount, which allowed Shaw to advance down the left flank. Shaw then
          dribbled and passed to Harry Kane, who switched play to Kieran
          Trippier on the right. Trippier's cross found Shaw, who had made a
          well-timed run into the box.
        </div>
        <div className="visual-table">
          <table>
            <thead>
              <tr>
                <th></th>
                <th>Time</th>
                <th>Player</th>
                <th>Action</th>
                <th className="hidden sm:table-cell">Outcome</th>
                <th className="hidden sm:table-cell">Team</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>0</td>
                <td>1m36s</td>
                <td>Raheem Sterling</td>
                <td>pass</td>
                <td className="hidden sm:table-cell">success</td>
                <td className="hidden sm:table-cell">England</td>
              </tr>
              <tr>
                <td>1</td>
                <td>1m39s</td>
                <td>Mason Mount</td>
                <td>dribble</td>
                <td className="hidden sm:table-cell">success</td>
                <td className="hidden sm:table-cell">England</td>
              </tr>
              <tr>
                <td>2</td>
                <td>1m40s</td>
                <td>Mason Mount</td>
                <td>pass</td>
                <td className="hidden sm:table-cell">success</td>
                <td className="hidden sm:table-cell">England</td>
              </tr>
              <tr>
                <td>3</td>
                <td>1m41s</td>
                <td>Luke Shaw</td>
                <td>dribble</td>
                <td className="hidden sm:table-cell">success</td>
                <td className="hidden sm:table-cell">England</td>
              </tr>
              <tr>
                <td>4</td>
                <td>1m44s</td>
                <td>Luke Shaw</td>
                <td>pass</td>
                <td className="hidden sm:table-cell">success</td>
                <td className="hidden sm:table-cell">England</td>
              </tr>
              <tr>
                <td>5</td>
                <td>1m45s</td>
                <td>Harry Kane</td>
                <td>dribble</td>
                <td className="hidden sm:table-cell">success</td>
                <td className="hidden sm:table-cell">England</td>
              </tr>
              <tr>
                <td>6</td>
                <td>1m49s</td>
                <td>Harry Kane</td>
                <td>pass</td>
                <td className="hidden sm:table-cell">success</td>
                <td className="hidden sm:table-cell">England</td>
              </tr>
              <tr>
                <td>7</td>
                <td>1m52s</td>
                <td>Kieran Trippier</td>
                <td>dribble</td>
                <td className="hidden sm:table-cell">success</td>
                <td className="hidden sm:table-cell">England</td>
              </tr>
              <tr>
                <td>8</td>
                <td>1m55s</td>
                <td>Kieran Trippier</td>
                <td>cross</td>
                <td className="hidden sm:table-cell">success</td>
                <td className="hidden sm:table-cell">England</td>
              </tr>
              <tr>
                <td>9</td>
                <td>1m57s</td>
                <td>Luke Shaw</td>
                <td>shot</td>
                <td className="hidden sm:table-cell">success</td>
                <td className="hidden sm:table-cell">England</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="visual-previews">
          <a
            href="img/statsbomb-showcase/shawGoal.png"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              loading="lazy"
              src="img/statsbomb-showcase/shawGoal.png"
              alt="Shaw Goal Breakdown"
            />
          </a>
        </div>
      </div>

      <div className="section-wrapper">
        <div className="visual-title">Shot Frame Freeze</div>
        <div className="visual-description">
          StatsBomb records player positions at the moment of each shot, which
          makes it possible to assess decision-making. The EURO 2020 Final
          contains no clear-cut missed passing opportunities, but the example
          below, one of Luke Shaw's shots, illustrates a decision point. Shaw
          opted for a low-xG shot rather than passing to Kalvin Phillips (No.
          14), who was positioned on his right with ample space. A pass to
          Phillips could have produced a better chance, either directly or by
          creating a more favourable situation given his position.
        </div>

        <div className="visual-previews">
          <a
            href="img/statsbomb-showcase/englandFrozenShot.png"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              loading="lazy"
              src="img/statsbomb-showcase/englandFrozenShot.png"
              alt="Shot frame freeze"
            />
          </a>
        </div>
      </div>

      <div className="section-wrapper">
        <div className="visual-title">Team Shot Profile</div>
        <div className="visual-description">
          A shot profile describes how a team creates its chances over a season,
          set against the league. Penalties are left out, because they would
          hide where the chances come from. The first panel maps every shot,
          sized by xG, with goals filled and counter-attacks in red. The second
          puts every team of the league on one chart: the share of shots taken
          after at most two passes, against the xG of an average shot. The third
          compares the team with the five best teams of the league: how many
          passes came before its shots.
        </div>
        <div className="visual-description mt-4">
          Leicester City, champions of the 2015/16 Premier League, were the most
          direct team of the season: 47.5% of their shots came after at most two
          passes, against 36.4% for the top five, and only 8.6% after ten or
          more, against 21.0%. Going direct did not cost them chance quality:
          they sit in the top right corner, with a higher xG per shot than
          almost any team of the league. Arsenal are the opposite: 28.7% of
          their shots came after at most two passes and 27.5% after ten or more.
          They sit in the top left corner, building up and getting good chances
          anyway.
        </div>

        <div className="visual-previews">
          <a
            href="img/statsbomb-showcase/shotProfile.png"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              loading="lazy"
              src="img/statsbomb-showcase/shotProfile.png"
              alt="Leicester City shot profile, 2015/16"
            />
          </a>
          <a
            href="img/statsbomb-showcase/shotProfileArsenal.png"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              loading="lazy"
              src="img/statsbomb-showcase/shotProfileArsenal.png"
              alt="Arsenal shot profile, 2015/16"
            />
          </a>
        </div>
      </div>

      <div className="section-wrapper">
        <div className="visual-title">Goalkeeper Passing Profile</div>
        <div className="visual-description">
          The same idea for the goalkeeper: how a team's goalkeeper distributes
          the ball over a season, against the league. The first panel shows
          where the passes landed, in percentage points against the league
          (purple is more than the league, sand fewer). The other two put every
          team on one chart: how often a team's possessions that begin with a
          goalkeeper pass reach the final third, against how long the goalkeeper
          plays it, and how well the team copes under pressure.
        </div>
        <div className="visual-description mt-4">
          Leicester's goalkeeper played 86.7% of passes long, against 68.2% for
          the league, with an average pass of 63.4 yards against 51.5. The cost
          was accuracy, 39.1% of passes completed against 56.5%, but Leicester
          reached the final third more often than any other team, and the zone
          map shows the passes landing in the opponent's half, in every zone to
          the right of the centre, and fewer in the middle of their own half.
          Arsenal's goalkeeper is the contrast: on the zone map no zone is more
          than four points from the league, and on the chart they play shorter
          than the league median while reaching the final third a little more
          often than the median team.
        </div>

        <div className="visual-previews">
          <a
            href="img/statsbomb-showcase/goalkeeperProfile.png"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              loading="lazy"
              src="img/statsbomb-showcase/goalkeeperProfile.png"
              alt="Leicester City goalkeeper passing profile, 2015/16"
            />
          </a>
          <a
            href="img/statsbomb-showcase/goalkeeperProfileArsenal.png"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              loading="lazy"
              src="img/statsbomb-showcase/goalkeeperProfileArsenal.png"
              alt="Arsenal goalkeeper passing profile, 2015/16"
            />
          </a>
        </div>
      </div>
    </div>
  );
}

export default StatsbombShowcase;
