import StoryPage from "./StoryPage";

const NETWORKS = [
  ["italyPassingNetwork.png", "Italy"],
  ["englandPassingNetwork.png", "England"],
];

function Figure({ file, alt }) {
  return (
    <a
      href={`img/football-analytics/${file}`}
      target="_blank"
      rel="noopener noreferrer"
    >
      <img src={`img/football-analytics/${file}`} alt={alt} />
    </a>
  );
}

function ItsComingRome() {
  return (
    <StoryPage title="It's coming Rome">
      <div className="mt-12 space-y-4 leading-6 text-justify">
        <p>
          In November 2017 Italy lost 1-0 in Stockholm and drew 0-0 at San Siro
          against Sweden, and for the first time since 1958 the Azzurri were not
          going to a World Cup. Roberto Mancini took over in May 2018 and built
          a young, proactive team that lost to Portugal that September and then
          simply stopped losing. By the time it reached the final of Euro 2020
          it had gone 33 matches without defeat, and it had never quite been
          believed.
        </p>
        <p>
          England had the opposite problem: they were believed in too much.
          Fifty-five years without a major trophy, and a song, Three Lions, that
          had been sung every summer since 1996 and whose chorus, it's coming
          home, had become both a hope and a joke. In that same tournament, Euro
          96, Gareth Southgate had missed the penalty that sent England out
          against Germany. Twenty-five years later he was the manager, and the
          semi-final and the final were at Wembley.
        </p>
        <p>
          Italy's road began in Rome, with 3-0 against Turkey, 3-0 against
          Switzerland and 1-0 against Wales: seven goals scored, none conceded.
          Then came harder nights: 2-1 after extra time against Austria, 2-1
          against Belgium, and a 1-1 draw with Spain at Wembley that Italy won
          on penalties. England had kept a clean sheet in their five first
          matches (1-0, 0-0, 1-0, 2-0 against Germany and 4-0 against Ukraine,
          in Rome of all places) and conceded for the first time in the
          tournament in the semi-final, a free kick from Denmark, before winning
          2-1 after extra time.
        </p>
        <p>
          The final, on 11 July 2021, lasted one minute and fifty-seven seconds
          before it had a score: Luke Shaw, at the far post, the fastest goal
          ever scored in a European Championship final. The move on the left has
          him twice: he took the ball on the left, carried it and found Kane,
          who switched play to Trippier on the other flank, and thirteen seconds
          after that first pass he was in the box to finish Trippier's cross.
          Five England players and twenty-one seconds, from Sterling's first
          pass to the shot.
        </p>
        <p>
          It was the best start England could have asked for, and the last thing
          they did with the ball for a long time. The next England shot came in
          the 55th minute. In the centre, the difference in expected goals
          minute by minute is England's only in the opening minutes; after that
          the line is Italy's, with a rise before half time, its highest point
          around Bonucci's equaliser in the 67th minute and two more in extra
          time. England is ahead again only briefly, at the start of the second
          half of extra time. The shot map on the right says the same in
          positions: Italy had 19 shots to England's 6, 2.08 expected goals to
          0.43, and 885 passes to 465, about two thirds of all the passes of the
          match, and nobody was able to take the lead again after the equaliser.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 items-center gap-4 md:grid-cols-3">
        <Figure
          file="goalBreakdownShaw.png"
          alt="How England's goal was built: Sterling, Mount, Shaw, Kane, Trippier and Shaw's shot"
        />
        <Figure
          file="momentum.png"
          alt="Expected goals, Italy minus England, minute by minute from kick-off to the end of extra time"
        />
        <Figure
          file="shotMap.png"
          alt="Every shot of the final, sized by expected goals: Italy to the right, England to the left"
        />
      </div>

      <div className="mt-8 space-y-4 leading-6 text-justify">
        <p>
          The two passing networks show how it went. The networks use only the
          passes made before each team's first substitution: each player is
          placed at the average position of his passes, the size of the circle
          is how many he made, and the thickness of a line is how often the two
          players found each other.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        {NETWORKS.map(([file, team]) => (
          <a
            key={team}
            href={`img/football-analytics/${file}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              src={`img/football-analytics/${file}`}
              alt={`${team} passing network, EURO 2020 final`}
            />
          </a>
        ))}
      </div>

      <div className="mt-8 space-y-4 leading-6 text-justify">
        <p>
          Italy's is a team around the centre circle: Jorginho and Verratti in
          the middle, the thickest lines running through them, Insigne and
          Palmieri on the left, Bonucci and Chiellini a few yards behind and
          joined by one of the thickest lines of the network. England's is a
          stretched team, deeper and lopsided on the left: Shaw is the highest
          and busiest player, Maguire his partner, and the strongest line of the
          network runs between them, while Kane, Mount and Sterling are small
          circles: they hardly ever got the ball.
        </p>
        <p>
          The penalty shoot-out was the last act. Berardi scored, Kane scored,
          Belotti was saved by Pickford, Maguire scored, Bonucci scored,
          Rashford hit the post, Bernardeschi scored, Donnarumma saved from
          Sancho, Pickford saved from Jorginho onto the post, Donnarumma saved
          from Saka, and Italy had won 3-2 after a match in which England had
          led for an hour. Less than four years after missing a World Cup, Italy
          were the champions of Europe. It had not come home. It had come to
          Rome.
        </p>
      </div>

      <div className="mt-8 md:mx-auto md:w-2/3">
        <Figure
          file="shootout.png"
          alt="The penalty shoot-out: where each penalty went in the goal, Italy on the left and England on the right"
        />
      </div>
    </StoryPage>
  );
}

export default ItsComingRome;
