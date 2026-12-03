/* English stories (the English version, owner 3 Dec 2026): short, simple stories for children learning English, at the
   same eight levels as the Hebrew stories (longer stories, more questions). Each story has questions with a picture
   on every answer, and `order`: the sentences the Story Puzzle puts back in order (as many as the level asks for).
   Pure TypeScript. */
import type { Story, StoryQuestion, StoryLevel } from '../content/stories.ts';
import type { QType } from '../content/storygen.ts';
import { enTextWords } from './letters.ts';

type Q = [q: string, type: QType, options: [emoji: string, label: string][], answer: number];

const story = (id: string, title: string, level: StoryLevel, paragraphs: string[][], qs: Q[], order: number[]): Story => ({
  id: 'en:' + id, title, kind: 'read', level, paragraphs,
  questions: qs.map(([q, type, options, answer]): StoryQuestion => ({ q, type, depth: type === 'why' || type === 'feel' || type === 'count' ? 'detail' : 'literal', options: options.map(([emoji, label]) => ({ emoji, label })), answer })),
  order, words: paragraphs.flat().flatMap(enTextWords), review: 'checked',
});

export const EN_STORIES: Story[] = [
  /* ------------------------------------------------------------ level 1 */
  story('cat', 'The Cat', 1, [['Sam has a cat.', 'The cat is big.', 'The cat sits on a mat.'], ['The cat sees a red ball.', 'The cat naps on the mat.']], [
    ['Who has a cat?', 'who', [['👦', 'Sam'], ['👧', 'Pam'], ['👴', 'Grandpa']], 0],
    ['What does the cat see?', 'what', [['🔴', 'a red ball'], ['🐟', 'a fish'], ['🐭', 'a mouse']], 0],
    ['What does the cat do on the mat?', 'what', [['😴', 'it naps'], ['🍽️', 'it eats'], ['🎵', 'it sings']], 0],
  ], [0, 2, 4]),
  story('dog', 'Dan and the Dog', 1, [['Dan has a dog.', 'The dog is tan.', 'The dog digs in the mud.'], ['Dan gets the dog.', 'Dan and the dog sit in the sun.']], [
    ['What color is the dog?', 'color', [['🟤', 'tan'], ['⚫', 'black'], ['⚪', 'white']], 0],
    ['Where does the dog dig?', 'where', [['🟫', 'in the mud'], ['🏖️', 'in the sand'], ['🛏️', 'in the bed']], 0],
    ['Where do Dan and the dog sit?', 'where', [['☀️', 'in the sun'], ['🌧️', 'in the rain'], ['🚗', 'in a car']], 0],
  ], [0, 2, 4]),
  story('hen', 'The Red Hen', 1, [['A red hen sits on six eggs.', 'One egg cracks.', 'A little chick gets out.'], ['The chick is wet.', 'The hen is glad.']], [
    ['How many eggs are there?', 'count', [['6️⃣', 'six'], ['2️⃣', 'two'], ['🔟', 'ten']], 0],
    ['What gets out of the egg?', 'what', [['🐤', 'a chick'], ['🐍', 'a snake'], ['🐟', 'a fish']], 0],
    ['How does the hen feel?', 'feel', [['😊', 'glad'], ['😢', 'sad'], ['😠', 'mad']], 0],
  ], [0, 1, 2]),

  /* ------------------------------------------------------------ level 2 */
  story('bus', 'Pip on the Bus', 2, [['Pip is a little pig.', 'Pip gets on the big red bus.', 'The bus goes up the hill.'], ['Pip sees a cow and a duck.', 'The bus stops at the farm.', 'Pip gets off and runs to Mom.']], [
    ['Who is Pip?', 'who', [['🐷', 'a pig'], ['🐶', 'a dog'], ['🐱', 'a cat']], 0],
    ['What color is the bus?', 'color', [['🔴', 'red'], ['🔵', 'blue'], ['🟡', 'yellow']], 0],
    ['What does Pip see?', 'what', [['🐮', 'a cow and a duck'], ['🦁', 'a lion and a fox'], ['🐟', 'a fish and a crab']], 0],
    ['Where does the bus stop?', 'where', [['🚜', 'at the farm'], ['🏫', 'at school'], ['🏖️', 'at the beach']], 0],
  ], [1, 2, 4, 5]),
  story('kite', 'The Kite', 2, [['Meg has a new kite.', 'It is pink and green.', 'Meg and Dad go to the park.'], ['The wind is strong.', 'The kite goes up, up, up!', 'Meg grins and claps.']], [
    ['Who has a kite?', 'who', [['👧', 'Meg'], ['👦', 'Ben'], ['👵', 'Grandma']], 0],
    ['What color is the kite?', 'color', [['🌸', 'pink and green'], ['🔵', 'blue and red'], ['⚫', 'black and white']], 0],
    ['Where do Meg and Dad go?', 'where', [['🌳', 'to the park'], ['🏪', 'to the shop'], ['🏫', 'to school']], 0],
    ['Why does the kite go up?', 'why', [['💨', 'the wind is strong'], ['🌧️', 'it rains'], ['🌙', 'it is night']], 0],
  ], [0, 2, 4, 5]),
  story('frog', 'Fred the Frog', 2, [['Fred is a green frog.', 'He sits on a log in the pond.', 'A fly zips past.'], ['Fred jumps and gets the fly!', 'Yum, yum!', 'Then Fred swims back to his log.']], [
    ['What is Fred?', 'who', [['🐸', 'a frog'], ['🐢', 'a turtle'], ['🐟', 'a fish']], 0],
    ['Where does Fred sit?', 'where', [['🪵', 'on a log'], ['🪨', 'on a rock'], ['🛏️', 'in a bed']], 0],
    ['What does Fred get?', 'what', [['🪰', 'a fly'], ['🐝', 'a bee'], ['🐛', 'a bug']], 0],
    ['What does Fred do at the end?', 'what', [['🏊', 'he swims back'], ['😴', 'he sleeps'], ['🎂', 'he eats cake']], 0],
  ], [0, 1, 3, 5]),

  /* ------------------------------------------------------------ level 3 */
  story('hat', 'The Lost Hat', 3, [['Tom has a blue hat.', 'One day, the wind takes the hat.', 'The hat lands in a tree.', 'Tom cannot get it.'], ['A big bird sits on the hat.', 'Tom asks the bird to give it back.', 'The bird drops the hat, and Tom is happy.']], [
    ['What color is the hat?', 'color', [['🔵', 'blue'], ['🔴', 'red'], ['🟢', 'green']], 0],
    ['What takes the hat?', 'what', [['💨', 'the wind'], ['🐶', 'a dog'], ['👧', 'a girl']], 0],
    ['Where does the hat land?', 'where', [['🌳', 'in a tree'], ['🌊', 'in the sea'], ['🏠', 'on a roof']], 0],
    ['Who sits on the hat?', 'who', [['🐦', 'a big bird'], ['🐱', 'a cat'], ['🐿️', 'a squirrel']], 0],
    ['How does Tom feel at the end?', 'feel', [['😊', 'happy'], ['😢', 'sad'], ['😴', 'sleepy']], 0],
  ], [0, 1, 2, 6]),
  story('cake', 'A Cake for Mom', 3, [['It is Mom\'s birthday.', 'Lily and Dad make a cake.', 'They mix eggs, milk and flour.', 'The cake goes in the oven.'], ['Lily puts six candles on top.', 'Mom comes home.', 'Surprise! Mom hugs Lily and Dad.']], [
    ['Whose birthday is it?', 'who', [['👩', 'Mom\'s'], ['👨', 'Dad\'s'], ['👧', 'Lily\'s']], 0],
    ['What do they make?', 'what', [['🎂', 'a cake'], ['🍕', 'a pizza'], ['🥪', 'a sandwich']], 0],
    ['How many candles does Lily put on top?', 'count', [['6️⃣', 'six'], ['3️⃣', 'three'], ['🔟', 'ten']], 0],
    ['What does Mom do?', 'what', [['🤗', 'she hugs them'], ['😴', 'she sleeps'], ['🏃', 'she runs away']], 0],
  ], [1, 2, 3, 4]),
  story('snowman', 'The Snowman', 3, [['It is a cold day.', 'The snow is white and soft.', 'Ben and Kim make a snowman.', 'They give him a carrot nose.'], ['Kim puts her red hat on him.', 'Then the sun comes out.', 'The snowman gets smaller and smaller.']], [
    ['What is the day like?', 'what', [['🥶', 'cold'], ['🥵', 'hot'], ['🌧️', 'rainy']], 0],
    ['What is the snowman\'s nose?', 'what', [['🥕', 'a carrot'], ['🍎', 'an apple'], ['🍌', 'a banana']], 0],
    ['What color is Kim\'s hat?', 'color', [['🔴', 'red'], ['🟣', 'purple'], ['🟢', 'green']], 0],
    ['Why does the snowman get smaller?', 'why', [['☀️', 'the sun comes out'], ['🐶', 'a dog eats it'], ['💨', 'the wind takes it']], 0],
  ], [2, 3, 4, 6]),

  /* ------------------------------------------------------------ level 4 */
  story('zoo', 'A Day at the Zoo', 4, [['Max and his class go to the zoo.', 'First, they see a tall giraffe.', 'It eats leaves from a tree.', 'Next, they see two lions.'], ['The lions are sleeping in the sun.', 'Then the monkeys swing and jump.', 'Max laughs at a little monkey with a banana.', 'At the end, they all eat lunch on the grass.']], [
    ['Where does the class go?', 'where', [['🦁', 'to the zoo'], ['🏖️', 'to the beach'], ['🏪', 'to a shop']], 0],
    ['What does the giraffe eat?', 'what', [['🍃', 'leaves'], ['🥩', 'meat'], ['🐟', 'fish']], 0],
    ['How many lions do they see?', 'count', [['2️⃣', 'two'], ['4️⃣', 'four'], ['1️⃣', 'one']], 0],
    ['Why does Max laugh?', 'why', [['🐒', 'a little monkey has a banana'], ['🦒', 'the giraffe sings'], ['🦁', 'a lion dances']], 0],
    ['Where do they eat lunch?', 'where', [['🌱', 'on the grass'], ['🚌', 'on the bus'], ['🏫', 'at school']], 0],
  ], [0, 1, 3, 5, 7]),
  story('rain', 'A Rainy Day', 4, [['Rain taps on the window.', 'Ella cannot play outside.', 'She is bored.', 'Then she has an idea.'], ['She gets paper, glue and crayons.', 'She makes a big paper boat.', 'When the rain stops, she puts the boat in a puddle.', 'The boat floats!']], [
    ['Why can\'t Ella play outside?', 'why', [['🌧️', 'it is raining'], ['🌙', 'it is night'], ['🤒', 'she is sick']], 0],
    ['How does Ella feel at first?', 'feel', [['😑', 'bored'], ['😊', 'happy'], ['😠', 'angry']], 0],
    ['What does Ella make?', 'what', [['⛵', 'a boat'], ['🪁', 'a kite'], ['🏠', 'a house']], 0],
    ['Where does she put the boat?', 'where', [['💧', 'in a puddle'], ['🛁', 'in the bath'], ['🌊', 'in the sea']], 0],
  ], [0, 2, 4, 5, 6]),
  story('rex', 'Where Is Rex?', 4, [['Rex is Nina\'s little dog.', 'One morning, Rex is not in his bed.', 'Nina looks under the table.', 'She looks behind the sofa.'], ['She looks in the garden.', 'Then she hears a bark.', 'Rex is in the car with Dad!', 'Dad and Rex are going to the shop.']], [
    ['Who is Rex?', 'who', [['🐶', 'a dog'], ['🐱', 'a cat'], ['🐰', 'a rabbit']], 0],
    ['What does Nina hear?', 'what', [['🐕', 'a bark'], ['🔔', 'a bell'], ['🎵', 'a song']], 0],
    ['Where is Rex?', 'where', [['🚗', 'in the car'], ['🛏️', 'in his bed'], ['🌳', 'in a tree']], 0],
    ['Where are Dad and Rex going?', 'where', [['🏪', 'to the shop'], ['🏫', 'to school'], ['🏖️', 'to the beach']], 0],
  ], [1, 2, 3, 5, 6]),

  /* ------------------------------------------------------------ level 5 */
  story('picnic', 'The Picnic', 5, [['On Sunday, Leo and his family have a picnic.', 'They go to a big green park near the lake.', 'Mom brings sandwiches and apples.', 'Leo brings his ball.'], ['They sit on a blanket under a tree.', 'Suddenly, some ants climb on the sandwiches!', 'Leo laughs and moves the food.'], ['After lunch, Leo and his sister play ball.', 'It is the best Sunday ever.']], [
    ['When is the picnic?', 'when', [['📅', 'on Sunday'], ['🌙', 'at night'], ['🏫', 'on a school day']], 0],
    ['Where is the park?', 'where', [['🏞️', 'near the lake'], ['🏙️', 'in the city'], ['⛰️', 'on a mountain']], 0],
    ['What does Leo bring?', 'what', [['⚽', 'his ball'], ['🪁', 'his kite'], ['📖', 'a book']], 0],
    ['What climbs on the sandwiches?', 'what', [['🐜', 'ants'], ['🐝', 'bees'], ['🐌', 'snails']], 0],
    ['Who plays ball with Leo?', 'who', [['👧', 'his sister'], ['👨', 'his dad'], ['🐶', 'his dog']], 0],
  ], [0, 2, 5, 7, 8]),
  story('garden', 'Grandma\'s Garden', 5, [['Grandma has a small garden.', 'Mia helps her every Saturday.', 'First, they dig little holes.', 'Then they put seeds in the holes.'], ['Mia waters the seeds with a red can.', 'Every week, Mia checks the garden.', 'After a month, green plants come up.'], ['Soon there are tomatoes and big sunflowers.', 'Mia is proud of her garden.']], [
    ['Who has a garden?', 'who', [['👵', 'Grandma'], ['👩', 'Mom'], ['👧', 'Mia']], 0],
    ['When does Mia help?', 'when', [['📅', 'every Saturday'], ['🌙', 'every night'], ['🎂', 'on her birthday']], 0],
    ['What do they put in the holes?', 'what', [['🌱', 'seeds'], ['🪨', 'rocks'], ['🥚', 'eggs']], 0],
    ['What color is the watering can?', 'color', [['🔴', 'red'], ['🟢', 'green'], ['🔵', 'blue']], 0],
    ['What grows in the garden?', 'what', [['🍅', 'tomatoes and sunflowers'], ['🍌', 'bananas'], ['🥕', 'carrots and onions']], 0],
    ['How does Mia feel?', 'feel', [['😊', 'proud'], ['😢', 'sad'], ['😨', 'scared']], 0],
  ], [2, 3, 4, 6, 7]),

  /* ------------------------------------------------------------ level 6 */
  story('moon', 'A Trip to the Moon', 6, [['Zoe loves the stars.', 'One night, she dreams that she is in a rocket.', 'The rocket goes up into the dark sky.', 'Zoe looks out of the window.', 'The Earth looks like a big blue ball.'], ['Soon the rocket lands on the moon.', 'Zoe jumps, and she floats very high!', 'She finds a little gray rock and puts it in her pocket.'], ['Then she hears her mom say good morning.', 'Zoe wakes up and smiles.']], [
    ['What does Zoe love?', 'what', [['⭐', 'the stars'], ['🐶', 'dogs'], ['🍰', 'cake']], 0],
    ['Where is Zoe in her dream?', 'where', [['🚀', 'in a rocket'], ['🚂', 'in a train'], ['⛵', 'in a boat']], 0],
    ['What does the Earth look like?', 'what', [['🔵', 'a big blue ball'], ['🍊', 'an orange'], ['⭐', 'a star']], 0],
    ['What happens when Zoe jumps?', 'what', [['🎈', 'she floats very high'], ['🤕', 'she falls down'], ['😴', 'she falls asleep']], 0],
    ['What does Zoe put in her pocket?', 'what', [['🪨', 'a little rock'], ['⭐', 'a star'], ['🍬', 'a candy']], 0],
    ['Why does Mom say good morning?', 'why', [['🌅', 'Zoe was dreaming'], ['🚀', 'Zoe came back from the moon'], ['🎂', 'it is her birthday']], 0],
  ], [1, 2, 5, 6, 7, 9]),
  story('shop', 'The Toy Shop', 6, [['Sam has five coins in his box.', 'He wants a toy car.', 'On Monday, he goes to the toy shop with his dad.'], ['The red car costs five coins.', 'The blue car costs six coins.', 'Sam counts his coins again.', 'He can buy the red car!', 'He pays and says thank you.'], ['On the way home, Sam holds the car tight.', 'At home, he races it on the floor.']], [
    ['How many coins does Sam have?', 'count', [['5️⃣', 'five'], ['6️⃣', 'six'], ['🔟', 'ten']], 0],
    ['What does Sam want?', 'what', [['🚗', 'a toy car'], ['🧸', 'a teddy bear'], ['⚽', 'a ball']], 0],
    ['Who goes to the shop with Sam?', 'who', [['👨', 'his dad'], ['👩', 'his mom'], ['👵', 'his grandma']], 0],
    ['Which car does Sam buy?', 'what', [['🔴', 'the red car'], ['🔵', 'the blue car'], ['🟢', 'the green car']], 0],
    ['Why can\'t Sam buy the blue car?', 'why', [['🪙', 'it costs six coins'], ['🚫', 'the shop is closed'], ['💔', 'it is broken']], 0],
    ['Where does Sam race the car?', 'where', [['🏠', 'on the floor at home'], ['🛣️', 'on the road'], ['🌳', 'in the park']], 0],
  ], [0, 1, 2, 6, 7, 9]),

  /* ------------------------------------------------------------ level 7 */
  story('friend', 'The New Girl', 7, [['A new girl comes to Ben\'s class.', 'Her name is Aya.', 'She is from a different country.', 'At first, Aya is quiet and sits alone.'], ['At lunch, Ben sees that Aya has no one to sit with.', 'He asks her to sit with him.', 'Aya smiles and sits down.', 'Ben shows her his drawing of a dragon.', 'Aya draws a cat with wings.', 'They both laugh.'], ['The next day, Aya and Ben play together at break.', 'Now they are best friends.']], [
    ['Who comes to Ben\'s class?', 'who', [['👧', 'a new girl'], ['👨‍🏫', 'a new teacher'], ['🐶', 'a dog']], 0],
    ['How is Aya at first?', 'feel', [['🤫', 'quiet'], ['😂', 'very loud'], ['😠', 'angry']], 0],
    ['What does Ben do at lunch?', 'what', [['🪑', 'he asks Aya to sit with him'], ['🏃', 'he runs away'], ['😴', 'he goes to sleep']], 0],
    ['What does Ben draw?', 'what', [['🐉', 'a dragon'], ['🐱', 'a cat'], ['🚗', 'a car']], 0],
    ['What does Aya draw?', 'what', [['🐱', 'a cat with wings'], ['🐉', 'a dragon'], ['🌳', 'a tree']], 0],
    ['What are Aya and Ben now?', 'what', [['🤝', 'best friends'], ['😠', 'angry kids'], ['👋', 'kids who never meet']], 0],
  ], [0, 3, 4, 5, 8, 11]),
  story('beach', 'At the Beach', 7, [['In the summer, Noa and her brother go to the beach with Grandpa.', 'The sand is hot, so they run to the water.', 'The waves are small and gentle.', 'Noa finds a pink shell.'], ['Her brother finds a little crab under a rock.', 'The crab walks sideways, and they giggle.', 'They put the crab back near the rock.'], ['Then they build a big sandcastle with towers.', 'A wave comes and washes one tower away.', 'Grandpa helps them build it again.', 'At sunset, they eat ice cream and go home.']], [
    ['Who goes to the beach with Noa?', 'who', [['👴', 'her brother and Grandpa'], ['👩', 'her mom'], ['👭', 'her friends']], 0],
    ['Why do they run to the water?', 'why', [['🔥', 'the sand is hot'], ['🦈', 'they see a shark'], ['🌧️', 'it is raining']], 0],
    ['What does Noa find?', 'what', [['🐚', 'a pink shell'], ['⭐', 'a star'], ['🪨', 'a rock']], 0],
    ['What does her brother find?', 'what', [['🦀', 'a little crab'], ['🐟', 'a fish'], ['🐢', 'a turtle']], 0],
    ['What washes a tower away?', 'what', [['🌊', 'a wave'], ['🐶', 'a dog'], ['💨', 'the wind']], 0],
    ['What do they eat at sunset?', 'what', [['🍦', 'ice cream'], ['🍕', 'pizza'], ['🍉', 'watermelon']], 0],
  ], [0, 1, 3, 4, 7, 8]),

  /* ------------------------------------------------------------ level 8 */
  story('robot', 'Robo the Robot', 8, [['Liam builds a robot from boxes, cans and bottle caps.', 'He calls it Robo.', 'Robo has two big eyes made of buttons.'], ['One night, Liam hears a noise in his room.', 'Robo is moving!', 'Robo blinks his button eyes and says hello.', 'Liam is surprised, but he is not scared.'], ['Robo wants to see the world.', 'They go out to the garden together.', 'Robo looks at the moon and the stars.', 'He touches a flower very gently.'], ['When the sun comes up, Robo stops moving.', 'Liam puts him back on the shelf.', 'Every night, Liam waits to see if Robo will wake up again.']], [
    ['What does Liam build Robo from?', 'what', [['📦', 'boxes, cans and bottle caps'], ['🧱', 'bricks'], ['🪵', 'wood']], 0],
    ['What are Robo\'s eyes made of?', 'what', [['🔘', 'buttons'], ['🍬', 'candy'], ['💡', 'lights']], 0],
    ['When does Robo move?', 'when', [['🌙', 'at night'], ['☀️', 'in the morning'], ['🏫', 'at school']], 0],
    ['How does Liam feel when Robo moves?', 'feel', [['😮', 'surprised, but not scared'], ['😱', 'very scared'], ['😠', 'angry']], 0],
    ['What does Robo want?', 'what', [['🌍', 'to see the world'], ['🍕', 'to eat pizza'], ['😴', 'to sleep']], 0],
    ['What does Robo touch?', 'what', [['🌸', 'a flower'], ['🐱', 'a cat'], ['🔥', 'a fire']], 0],
    ['What happens when the sun comes up?', 'what', [['🛑', 'Robo stops moving'], ['💃', 'Robo dances'], ['🏃', 'Robo runs away']], 0],
  ], [0, 3, 4, 7, 8, 11, 12]),
  story('race', 'The Big Race', 8, [['Every year, the town has a big bike race.', 'This year, Ruby wants to win.', 'Every day after school, she rides her bike up and down the hill.', 'Her legs get strong.'], ['On the day of the race, there are twenty kids at the start.', 'Ready, set, go!', 'Ruby rides fast, but a boy named Jack is faster.', 'Near the end, the chain falls off Jack\'s bike.', 'He stops and looks sad.'], ['Ruby stops too and helps him fix the chain.', 'They ride to the finish line together.', 'Ruby and Jack come in third and fourth.', 'But the whole town claps for them.', 'Ruby does not win the race, but she wins a new friend.']], [
    ['What kind of race is it?', 'what', [['🚲', 'a bike race'], ['🏃', 'a running race'], ['🏊', 'a swimming race']], 0],
    ['What does Ruby do every day after school?', 'what', [['⛰️', 'she rides up and down the hill'], ['📺', 'she watches TV'], ['🎹', 'she plays the piano']], 0],
    ['How many kids are at the start?', 'count', [['👥', 'twenty'], ['✌️', 'two'], ['☝️', 'one']], 0],
    ['What happens to Jack\'s bike?', 'what', [['⛓️', 'the chain falls off'], ['💥', 'it breaks in two'], ['🎈', 'it flies away']], 0],
    ['What does Ruby do then?', 'what', [['🔧', 'she helps Jack'], ['🏆', 'she wins the race'], ['😢', 'she cries']], 0],
    ['How do Ruby and Jack finish?', 'how', [['🤝', 'together'], ['🥇', 'Ruby is first'], ['🚫', 'they do not finish']], 0],
    ['What does Ruby win?', 'what', [['👫', 'a new friend'], ['🏆', 'a cup'], ['🚲', 'a new bike']], 0],
  ], [0, 1, 4, 6, 7, 9, 10]),
];

export const EN_STORY: Record<string, Story> = Object.fromEntries(EN_STORIES.map((s) => [s.id, s]));
