--
-- PostgreSQL database dump
--

\restrict ycTskrq2BAUg5sNpmRUREeMq249RJNpZKEe6MBDmNp1OsGvHkSuyeGoEegjVB2d

-- Dumped from database version 16.15 (Debian 16.15-1.pgdg13+2)
-- Dumped by pg_dump version 16.15 (Debian 16.15-1.pgdg13+2)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: DocType; Type: TYPE; Schema: public; Owner: skybell
--

CREATE TYPE public."DocType" AS ENUM (
    'QUOTATION',
    'CONTRACT',
    'INVOICE',
    'OTHER'
);


ALTER TYPE public."DocType" OWNER TO skybell;

--
-- Name: JobStatus; Type: TYPE; Schema: public; Owner: skybell
--

CREATE TYPE public."JobStatus" AS ENUM (
    'PENDING',
    'SITE_VISITED',
    'REVISIT_REQUIRED',
    'POSTPONED',
    'QUOTATION_SENT',
    'COMPLETED',
    'CANCELLED'
);


ALTER TYPE public."JobStatus" OWNER TO skybell;

--
-- Name: QuotationStatus; Type: TYPE; Schema: public; Owner: skybell
--

CREATE TYPE public."QuotationStatus" AS ENUM (
    'NOT_SENT',
    'SENT',
    'APPROVED',
    'REJECTED'
);


ALTER TYPE public."QuotationStatus" OWNER TO skybell;

--
-- Name: Role; Type: TYPE; Schema: public; Owner: skybell
--

CREATE TYPE public."Role" AS ENUM (
    'ADMIN',
    'STAFF'
);


ALTER TYPE public."Role" OWNER TO skybell;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: AuditLog; Type: TABLE; Schema: public; Owner: skybell
--

CREATE TABLE public."AuditLog" (
    id text NOT NULL,
    "userId" text,
    action text NOT NULL,
    "entityType" text NOT NULL,
    "entityId" text NOT NULL,
    metadata jsonb,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."AuditLog" OWNER TO skybell;

--
-- Name: BomItem; Type: TABLE; Schema: public; Owner: skybell
--

CREATE TABLE public."BomItem" (
    id text NOT NULL,
    "siteId" text NOT NULL,
    category text NOT NULL,
    item text NOT NULL,
    quantity text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    section text
);


ALTER TABLE public."BomItem" OWNER TO skybell;

--
-- Name: Document; Type: TABLE; Schema: public; Owner: skybell
--

CREATE TABLE public."Document" (
    id text NOT NULL,
    "siteId" text NOT NULL,
    filename text NOT NULL,
    "originalName" text NOT NULL,
    "docType" public."DocType" DEFAULT 'OTHER'::public."DocType" NOT NULL,
    "uploadedById" text,
    "uploadedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."Document" OWNER TO skybell;

--
-- Name: Photo; Type: TABLE; Schema: public; Owner: skybell
--

CREATE TABLE public."Photo" (
    id text NOT NULL,
    "siteId" text NOT NULL,
    filename text NOT NULL,
    "originalName" text NOT NULL,
    caption text,
    "uploadedById" text,
    "uploadedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."Photo" OWNER TO skybell;

--
-- Name: Site; Type: TABLE; Schema: public; Owner: skybell
--

CREATE TABLE public."Site" (
    id text NOT NULL,
    engineer text NOT NULL,
    "microbusinessManager" text NOT NULL,
    "customerName" text NOT NULL,
    address text NOT NULL,
    "contactNumber" text,
    scope text,
    "jobStatus" public."JobStatus" DEFAULT 'PENDING'::public."JobStatus" NOT NULL,
    "jobStatusNote" text,
    "quotationStatus" public."QuotationStatus" DEFAULT 'NOT_SENT'::public."QuotationStatus" NOT NULL,
    "solutionDetailsLochana" text,
    "solutionDetailsBuddika" text,
    lat double precision,
    lng double precision,
    "geocodedAt" timestamp(3) without time zone,
    "createdById" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "customerRequirement" text,
    "invoiceNumber" text,
    "poNumber" text,
    "emailToMb" text,
    "quotationNote" text,
    "uatStatus" text
);


ALTER TABLE public."Site" OWNER TO skybell;

--
-- Name: Task; Type: TABLE; Schema: public; Owner: skybell
--

CREATE TABLE public."Task" (
    id text NOT NULL,
    "siteId" text NOT NULL,
    description text NOT NULL,
    done boolean DEFAULT false NOT NULL,
    "doneAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."Task" OWNER TO skybell;

--
-- Name: TravelExpense; Type: TABLE; Schema: public; Owner: skybell
--

CREATE TABLE public."TravelExpense" (
    id text NOT NULL,
    "siteId" text,
    "userId" text,
    date timestamp(3) without time zone NOT NULL,
    purpose text NOT NULL,
    amount double precision NOT NULL,
    "distanceKm" double precision,
    "receiptFilename" text,
    "receiptOriginalName" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "fromLocation" text,
    "toLocation" text,
    "transportMode" text,
    "tripId" text,
    type text
);


ALTER TABLE public."TravelExpense" OWNER TO skybell;

--
-- Name: User; Type: TABLE; Schema: public; Owner: skybell
--

CREATE TABLE public."User" (
    id text NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    "passwordHash" text NOT NULL,
    role public."Role" DEFAULT 'STAFF'::public."Role" NOT NULL,
    "mustResetPassword" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."User" OWNER TO skybell;

--
-- Name: VoiceNote; Type: TABLE; Schema: public; Owner: skybell
--

CREATE TABLE public."VoiceNote" (
    id text NOT NULL,
    "siteId" text NOT NULL,
    filename text NOT NULL,
    "durationSeconds" integer,
    label text,
    "recordedById" text,
    "recordedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."VoiceNote" OWNER TO skybell;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: skybell
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


ALTER TABLE public._prisma_migrations OWNER TO skybell;

--
-- Data for Name: AuditLog; Type: TABLE DATA; Schema: public; Owner: skybell
--

COPY public."AuditLog" (id, "userId", action, "entityType", "entityId", metadata, "createdAt") FROM stdin;
\.


--
-- Data for Name: BomItem; Type: TABLE DATA; Schema: public; Owner: skybell
--

COPY public."BomItem" (id, "siteId", category, item, quantity, "createdAt", section) FROM stdin;
cmuskmw80001berixn0vrfboo	cmuskmw71000derixztei18rh	Network	Faceplates	20	2026-10-03 15:53:13.632	\N
cmuskmw82001derixjc3x109y	cmuskmw71000derixztei18rh	Network	RJ45 Clips/Keystone Jacks	20	2026-10-03 15:53:13.634	\N
cmuskmw83001ferix3z7uzlew	cmuskmw71000derixztei18rh	Intercom	Intercom Cable	500 m	2026-10-03 15:53:13.636	\N
cmuskmw85001herixrv1qur8x	cmuskmw71000derixztei18rh	Intercom	PVC Conduit	230 m	2026-10-03 15:53:13.637	\N
cmuskmw86001jerixqzl90nh6	cmuskmw71000derixztei18rh	Intercom	Surface Box (Sun Box)	18	2026-10-03 15:53:13.639	\N
cmuskmw88001lerixg9s7dsp4	cmuskmw71000derixztei18rh	Intercom	Face Plate	18	2026-10-03 15:53:13.64	\N
cmuskmw89001nerix5u9pn1bu	cmuskmw71000derixztei18rh	Installation & Civil Works	Labour Charges	1	2026-10-03 15:53:13.642	\N
cmuskmw8b001perixt76fsv76	cmuskmw71000derixztei18rh	Installation & Civil Works	Transport Charges	1	2026-10-03 15:53:13.643	\N
cmuskmw8c001rerixyuc22uzt	cmuskmw71000derixztei18rh	Installation & Civil Works	Wall Cutting/Chasing	1	2026-10-03 15:53:13.645	\N
cmuskmw8e001terixrnj9u9lp	cmuskmw71000derixztei18rh	Installation & Civil Works	1/4 PVC Casing	As Required	2026-10-03 15:53:13.646	\N
cmuskmw9v003terixncrn8mq6	cmuskmw75000herixndv510xh	PABX Equipment	PABX System	1	2026-10-03 15:53:13.699	\N
cmuskmw9w003verixzi8sqsf4	cmuskmw75000herixndv510xh	PABX Equipment	Normal Telephones	2	2026-10-03 15:53:13.701	\N
cmuskmw9y003xerixgsizbu7h	cmuskmw75000herixndv510xh	Network & Cabling	Cable	75m	2026-10-03 15:53:13.702	\N
cmuskmw9z003zerixgudck1v1	cmuskmw75000herixndv510xh	Network & Cabling	RJ45 Clips/Keystone Jacks	4	2026-10-03 15:53:13.704	\N
cmuskmwa00041erixgdd6fa5v	cmuskmw75000herixndv510xh	Network & Cabling	Face Plates	4	2026-10-03 15:53:13.705	\N
cmuskmwa20043erixm89hpws9	cmuskmw75000herixndv510xh	Network & Cabling	Surface Boxes (Sun Boxes)	4	2026-10-03 15:53:13.706	\N
cmuskmwa30045erixxhk7lkk8	cmuskmw75000herixndv510xh	Conduits & Casing	1/4" PVC Casing	21m	2026-10-03 15:53:13.708	\N
cmuskmwa40047erixhtm77ivi	cmuskmw75000herixndv510xh	Conduits & Casing	PVC Conduit Pipe	32m	2026-10-03 15:53:13.709	\N
cmuskmwa60049erixdabje4x4	cmuskmw75000herixndv510xh	Conduits & Casing	2" PVC Casing	2.5m	2026-10-03 15:53:13.71	\N
note5fbc88f2217521546754	cmuskmw75000herixndv510xh	Note	The 1 CLI phone and 2 normal phones are existing	-	2026-10-04 08:48:30.93	\N
cmuskmw8f001verixqbp93wnf	cmuskmw7h000terix2p6cb64b	PABX Solution	Intercom Extensions	32 Wired	2026-10-03 15:53:13.648	Wired PABX
cmuskmw8h001xerixr6k70kfm	cmuskmw7h000terix2p6cb64b	PABX Solution	Intercom Extensions	32 Wireless IP	2026-10-03 15:53:13.649	Wireless IP PABX
cmuskmw8j001zerixzzmn8t60	cmuskmw7h000terix2p6cb64b	PABX Solution	Operator Phone	1 Analog/Digital	2026-10-03 15:53:13.651	Wired PABX
cmuskmw8k0021erix6nukyue1	cmuskmw7h000terix2p6cb64b	PABX Solution	Operator Phone	1 IP Phone	2026-10-03 15:53:13.652	Wireless IP PABX
cmuskmw8l0023erix30nxbwti	cmuskmw7h000terix2p6cb64b	PABX Solution	PABX	1	2026-10-03 15:53:13.654	Wired PABX
cmuskmw8n0025erixlo4jkjkl	cmuskmw7h000terix2p6cb64b	PABX Solution	PABX	1 IP PBX	2026-10-03 15:53:13.655	Wireless IP PABX
cmuskmw95002xerixd68are2s	cmuskmw7v0017erixxhubiw0t	PEO TV Equipment	PEO TV Set-Top Boxes	9	2026-10-03 15:53:13.674	PEO TV
cmuskmw97002zerix3eoalqw1	cmuskmw7v0017erixxhubiw0t	PEO TV Equipment	Network Switch	1	2026-10-03 15:53:13.676	PEO TV
cmuskmw8o0027erix6l54li4m	cmuskmw7h000terix2p6cb64b	PABX Solution	Rack	1	2026-10-03 15:53:13.656	Wired PABX
cmuskmw8p0029erixr1rydgrv	cmuskmw7h000terix2p6cb64b	PABX Solution	Rack	1	2026-10-03 15:53:13.658	Wireless IP PABX
cmuskmw8r002berixvewiqmhi	cmuskmw7h000terix2p6cb64b	PABX Solution	Access Points	7	2026-10-03 15:53:13.659	Wireless IP PABX
cmuskmw8s002derixgrwxtim1	cmuskmw7h000terix2p6cb64b	PABX Solution	Cable Required	1900 m	2026-10-03 15:53:13.66	Wired PABX
cmuskmw8t002ferixq2fx4w8o	cmuskmw7h000terix2p6cb64b	PABX Solution	Cable Required	350 m	2026-10-03 15:53:13.662	Wireless IP PABX
cmuskmw8u002herixqj88uxri	cmuskmw7h000terix2p6cb64b	PABX Solution	Face Plates	33	2026-10-03 15:53:13.663	Wired PABX
cmuskmw8w002jerixvz4gvub3	cmuskmw7h000terix2p6cb64b	PABX Solution	Surface Boxes	33	2026-10-03 15:53:13.664	Wired PABX
cmuskmw8x002lerix12en49u7	cmuskmw7h000terix2p6cb64b	PABX Solution	2in Casing	7 m	2026-10-03 15:53:13.666	Wired PABX
cmuskmw8z002nerix3x76xrsz	cmuskmw7h000terix2p6cb64b	PABX Solution	1in Casing	105 m	2026-10-03 15:53:13.667	Wired PABX
cmuskmw90002perix657ow2dn	cmuskmw7h000terix2p6cb64b	PABX Solution	1/4 Casing	488 m	2026-10-03 15:53:13.668	Wired PABX
cmuskmw91002rerixfy0gt14w	cmuskmw7h000terix2p6cb64b	PABX Solution	1/4 Casing	21 m	2026-10-03 15:53:13.67	Wireless IP PABX
cmuskmw93002terixwchf6ar1	cmuskmw7h000terix2p6cb64b	PABX Solution	Existing Metal Cable Tray	Used	2026-10-03 15:53:13.671	Wired PABX
cmuskmw94002verix56if51pe	cmuskmw7h000terix2p6cb64b	PABX Solution	Existing Metal Cable Tray	Used	2026-10-03 15:53:13.672	Wireless IP PABX
cmuskmw990031erixctscubia	cmuskmw7v0017erixxhubiw0t	Network Cabling & Accessories	Cat6 Cable	372.5m	2026-10-03 15:53:13.677	PEO TV
cmuskmw9a0033erixesb2mx04	cmuskmw7v0017erixxhubiw0t	Network Cabling & Accessories	RJ45 Clips/Keystone Jacks	9	2026-10-03 15:53:13.679	PEO TV
cmuskmw9b0035erix18g1pnph	cmuskmw7v0017erixxhubiw0t	Network Cabling & Accessories	Face Plates	9	2026-10-03 15:53:13.68	PEO TV
cmuskmw9d0037erix9xxt8ldl	cmuskmw7v0017erixxhubiw0t	Network Cabling & Accessories	Surface Boxes (Sun Boxes)	9	2026-10-03 15:53:13.681	PEO TV
cmuskmw9e0039erixdje6wotd	cmuskmw7v0017erixxhubiw0t	Conduits & Casing	1/4" PVC Casing	120m	2026-10-03 15:53:13.683	PEO TV
cmuskmw9h003derix8vjmbbuf	cmuskmw7v0017erixxhubiw0t	Conduits & Casing	PVC Conduit	24m	2026-10-03 15:53:13.685	PEO TV
cmuskmw9k003herix32lo9ewp	cmuskmw7v0017erixxhubiw0t	Network Equipment	Ceiling Access Points	4	2026-10-03 15:53:13.688	Access Point Installation
cmuskmw9m003jerixq9ri0aqf	cmuskmw7v0017erixxhubiw0t	Network Equipment	Network Switch	1	2026-10-03 15:53:13.69	Access Point Installation
cmuskmw9n003lerixu8arym42	cmuskmw7v0017erixxhubiw0t	Network Cabling & Accessories	RJ45 Clips/Keystone Jacks	8	2026-10-03 15:53:13.692	Access Point Installation
cmuskmw9p003nerixfvplegyb	cmuskmw7v0017erixxhubiw0t	Network Cabling & Accessories	Network Cable	133m	2026-10-03 15:53:13.693	Access Point Installation
cmuskmw9r003perixxucsq35g	cmuskmw7v0017erixxhubiw0t	Conduits & Casing	1/4" PVC Casing	60m	2026-10-03 15:53:13.695	Access Point Installation
cmuskmw9t003rerix41l44s2n	cmuskmw7v0017erixxhubiw0t	Installation & Services	Installation, Testing & Commissioning	1	2026-10-03 15:53:13.697	Access Point Installation
cmuskmw9g003berix1vrnofnj	cmuskmw7v0017erixxhubiw0t	Conduits & Casing	Black Pipe	30m	2026-10-03 15:53:13.684	PEO TV
nr27bafa2004d55e7feaecae	cmuskmw7h000terix2p6cb64b	PABX Solution	1in Casing	Not Required	2026-10-03 15:53:13.668	Wireless IP PABX
nra1888eb91a907e0b06ffbf	cmuskmw7h000terix2p6cb64b	PABX Solution	2in Casing	Not Required	2026-10-03 15:53:13.667	Wireless IP PABX
nra400a59ac5b5880089c427	cmuskmw7h000terix2p6cb64b	PABX Solution	Access Points	Not Required	2026-10-03 15:53:13.658	Wired PABX
nr28d67dc526c56bff16c989	cmuskmw7h000terix2p6cb64b	PABX Solution	Face Plates	Not Required	2026-10-03 15:53:13.664	Wireless IP PABX
nr481a9d8c9291a078c8f45c	cmuskmw7h000terix2p6cb64b	PABX Solution	Surface Boxes	Not Required	2026-10-03 15:53:13.665	Wireless IP PABX
\.


--
-- Data for Name: Document; Type: TABLE DATA; Schema: public; Owner: skybell
--

COPY public."Document" (id, "siteId", filename, "originalName", "docType", "uploadedById", "uploadedAt") FROM stdin;
\.


--
-- Data for Name: Photo; Type: TABLE DATA; Schema: public; Owner: skybell
--

COPY public."Photo" (id, "siteId", filename, "originalName", caption, "uploadedById", "uploadedAt") FROM stdin;
\.


--
-- Data for Name: Site; Type: TABLE DATA; Schema: public; Owner: skybell
--

COPY public."Site" (id, engineer, "microbusinessManager", "customerName", address, "contactNumber", scope, "jobStatus", "jobStatusNote", "quotationStatus", "solutionDetailsLochana", "solutionDetailsBuddika", lat, lng, "geocodedAt", "createdById", "createdAt", "updatedAt", "customerRequirement", "invoiceNumber", "poNumber", "emailToMb", "quotationNote", "uatStatus") FROM stdin;
cmuskmw6n0001erixloap049x	Ms. Lakmini	Unassigned	Mr. C S NANAYAKKARA	793A, Waragoda Road, Singharamulla, Kelaniya	\N	Wi-Fi mesh solution	SITE_VISITED	Site Visited	SENT	6 APs, 6 peo tv	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.583	2026-10-03 15:53:13.583	\N	\N	\N	\N	\N	\N
cmuskmw6q0003erixvoh1w5lv	Ms. Lakmini	Unassigned	EEC Trading Pvt Ltd	577, Kotte Road, Pita Kotte, 2nd Floor	0777607970	2 Unit intercom, New Direct Internet connection	SITE_VISITED	Site Visited	SENT	\N	20m- LKR 18900	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.586	2026-10-03 15:53:13.586	\N	\N	\N	\N	\N	\N
cmuskmw6u0007erixbbmt3fic	Ms. Lakmini	Unassigned	Mr. Hasitha	509/1, Koswatte Road, Aggona Junction, Gothatuwa	0777212799	CCTV & PBX Solutions	SITE_VISITED	Site Visited (Pabx only)	SENT	PABX, 6 telephones(1 system phone and 5 telephones)	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.591	2026-10-03 15:53:13.591	\N	\N	\N	\N	\N	\N
cmuskmw6w0009erixcm8xam8t	Ms. Lakmini	Unassigned	Free Trade Zones & General Services Employees Union	No. 17/7, Kuruppu Road, Colombo 8	0719713148	Intercom Solutions	SITE_VISITED	Site Visited	NOT_SENT	1 CLI operator phone, 2 normal phones ,wireless phone	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.593	2026-10-03 15:53:13.593	\N	\N	\N	\N	\N	\N
cmuskmw6z000berixu74psd7v	Ms. Lakmini	Unassigned	Sineli Enterprises - Mr. Karunathilaka	72/A, Sunanda Place, Rukmale, Pannipitiya	0772245336	Network Cabling	POSTPONED	Customer postponed to July 4th after 12pm	NOT_SENT	\N	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.595	2026-10-03 15:53:13.595	\N	\N	\N	\N	\N	\N
cmuskmw73000ferixzgma221u	Ms. Lakmini	Unassigned	Mr. Wegapitiya's House	Royal Court, Koswatta Rd, Sri Jayawardenepura Kotte	Site Eng - 0717069099	Wifi solutions, Peo Tv	SITE_VISITED	Sited visited	SENT	5 peo tv set-top box, 4 wall mount APs ( ground floor-1AP , first floor- 2 APs, second floor- 1 AP), 1 Switch for APs, 2 switch for peotv	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.599	2026-10-03 15:53:13.599	\N	\N	\N	\N	\N	\N
cmuskmw7f000rerixaoutf1km	Teleshop Maharagama	Unassigned	Mr. Chandrapala	1/5a, Kahanthota Road, Malabe	777586735/ 112562929	5 Unit PBX Solution	SITE_VISITED	Site Visited	SENT	5 intercom	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.611	2026-10-03 15:53:13.611	\N	\N	\N	\N	\N	\N
cmuskmw7k000xerixpb7dk4tb	Ms. Silshara	Unassigned	Sineli Enterprises - Mr. Karunathilaka	72/A, Sunanda Place, Rukmale, Pannipitiya	0772245336	Network Cabling	POSTPONED	Customer postponed to July 4th after 12pm	NOT_SENT	\N	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.617	2026-10-03 15:53:13.617	\N	\N	\N	\N	\N	\N
cmuskmw7m000zerix56lc47f0	Ms. Silshara	Unassigned	Dharmasena Marawila	359, Highlevel Road, Maharagama	0712685212	Networking Cable	SITE_VISITED	Site Visited	SENT	Wireless connection for 3 laptops: 1 AP with 8m network cable	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.619	2026-10-03 15:53:13.619	\N	\N	\N	\N	\N	\N
cmuskmw7o0011erixwskam7v1	Ms. Silshara	Unassigned	Limo Enterprises Pvt Ltd	No.250/1/D, Pitipana South, Dolahena, Homagama	0710713950	PABX Solutions	PENDING	\N	NOT_SENT	\N	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.621	2026-10-03 15:53:13.621	\N	\N	\N	\N	\N	\N
cmuskmw7r0013erixvz0p0s2f	Ms. Silshara	Unassigned	Mrs. FZ Mirzard	15/8, P. Ruben Perus Mw, Kalubowila, Dehiwala	0112723791/ 0779738318	Wi-Fi expansion at home/low cost	PENDING	\N	NOT_SENT	\N	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.623	2026-10-03 15:53:13.623	\N	\N	\N	\N	\N	\N
cmuskmw7v0017erixxhubiw0t	Ms. Silshara	Unassigned	Bansri Villa	12 Hotel Road, Mount Lavinia	0772120170	9 PEO TV connections and two fiber line connections	SITE_VISITED	Site Visited	NOT_SENT	9 Peo Tv: Cable 372.5 m. 1/4 case 120 m, black pipe 30m, conduit 24 m, 9 Peo TV set-top box, faceplate/sun box 9, Switch\n\nAccess Points: 4 Aps wireless	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.627	2026-10-03 15:53:13.627	\N	\N	\N	\N	\N	\N
cmuskmw7t0015erixvkj57gl9	Ms. Silshara	Unassigned	Dilaj Lounge Pvt Ltd	No. 27, Uyana Road, Moratuwa	Ajith Cooray - 0776684141	Voice Logger Service.	SITE_VISITED	Site Visited	SENT	Voice Logger Service.	\N	6.7926645	79.8747673	2026-10-04 08:30:56.732	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.625	2026-10-04 08:30:56.736	\N	\N	\N	\N	\N	\N
cmuskmw6s0005erix6nnhnwjk	Ms. Lakmini	Unassigned	Mr. Hareem	10, Alfred House Garden, Colombo	0777781975	CCTV, WIFI, Intercom Solutions	SITE_VISITED	Site Visited	NOT_SENT	CCTV connection with 32 high quality camers, Internet connection, 32 intercom connection(2 system phones and 30 phones).*Cabling and faceplateing are done owner*	\N	6.8989876	79.8546045	2026-10-04 08:31:43.711	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.589	2026-10-04 08:31:43.715	\N	\N	\N	\N	\N	\N
cmuskmw77000jerixtmk9szue	Ms. Silshara	Unassigned	NAITA	581, Galle Road, Katubedda, Moratuwa	0741603931	wifi Sollution and PABX Solution	SITE_VISITED	Site Visited	NOT_SENT	\N	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.603	2026-10-03 15:53:13.603	\N	\N	\N	\N	\N	\N
cmuskmw79000lerixd5qmcua4	Ms. Silshara	Unassigned	WIH Hospitality Management PVT LTD	12, Kendahenawaththa Road, Depanama, Pannipitiya	0771051115	4 Unit Intercom	SITE_VISITED	Site Visited	SENT	50m Cable for intercom, 2 conduts, 3 casins	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.606	2026-10-03 15:53:13.606	\N	\N	\N	\N	\N	\N
cmuskmw7b000nerixjo6lq81a	Ms. Silshara	Unassigned	HHCO Industries, Pvt Ltd	53/27, 3rd Lane, Cemetery Road, Talapithpitiya, Nugegoda	705000101 / 112855136	2 Unit intercom New Line, Voice Recorder	SITE_VISITED	Site Visited	SENT	Voice recorder	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.607	2026-10-03 15:53:13.607	\N	\N	\N	\N	\N	\N
cmuskmw71000derixztei18rh	Ms. Lakmini	Unassigned	Allied Trading International (Pvt) Ltd - Mr. Sabry	301, Old Moor St, Colombo	0778446666	Network Cabling	REVISIT_REQUIRED	Revisit	NOT_SENT	3rd floor \nNetwork: 20 Faceplate, RJ45 Clips for 20 network points\n\nIntercom: 500 m of cable, 230m of conduct, sunbox 18, phase plate 18	3rd floor \nNetwork: 20 Faceplate, RJ45 Clips for 20 network points\n\nIntercom: 500 m of cable, 230m of conduct, sunbox 18, phase plate 18\n\nother: Labour charges, transport, wall cutting, 1/4 casing	6.9397305	79.8615087	2026-10-04 08:30:49.989	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.597	2026-10-04 08:30:49.992	\N	\N	\N	\N	\N	\N
cmuskmw7h000terix2p6cb64b	Ms. Silshara	Unassigned	Mr. Joel Ravi - Mode Residencies	3, Beach Road, Mount Lavinia	0771546546/ 0767292850	PABX Solutions	SITE_VISITED	Site visited with slt acc	NOT_SENT	PABX Wired: 32 intercom for 32 apartments, 1 operator phone, 1 pabx, Rack for PABX | 1900m cable, 33 face plates, 33 sunbox, 7m of 2inch case, 105m of 1inch case, 488m of small case. (There is a metal cable starting from the basement)\n\nPABX Wireless: 32 intercom (IP), 1 operator phone (IP), 1 pabx(IP), Rack for PABX, 7 Ceiling APs | 350m of cable, 21m of small case	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.613	2026-10-03 15:53:13.613	\N	\N	\N	\N	\N	\N
cmuskmw7i000verix1rzamsva	Ms. Silshara	Unassigned	Mr. Saheshan Sanmigalingam	24/10, 3rd Lane, Wanatha Road, Gangodawila, Nugegoda	0719788728	MESH Solutions, Peo BIZ, PABX Solutions	SITE_VISITED	Site Visited	SENT	Internet conection with ONT (85m from FDP), 6 telephones(1 system phone and 5 telephones), 7 peo tv ,7 APs (4 wall mount and 3 ceiling), Pabx, Switch for APs	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.615	2026-10-03 15:53:13.615	\N	\N	\N	\N	\N	\N
cmuskmw7x0019erixhkgn4znm	Ms. Silshara	Unassigned	Mr. Regulan	10C, 1/2, Gregory Place, Dehiwala	0771733144	Network Wiring installation	SITE_VISITED	Site Visited	NOT_SENT	\N	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.629	2026-10-03 15:53:13.629	\N	\N	\N	\N	\N	\N
cmuskmw7d000perixp0kkqfy1	Ms. Silshara	Unassigned	HydraChem (Pvt) Ltd	442, High Level Road, Pannipitiya	0704430590	4 Unit Intercom	POSTPONED	Postponed By Customer	NOT_SENT	\N	\N	6.8452082	79.9393691	2026-10-04 08:31:38.169	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.609	2026-10-04 08:31:38.173	\N	\N	\N	\N	\N	\N
cmuskmw75000herixndv510xh	Ms. Lakmini	Unassigned	Financial Ombudsman Office	Financial Ombudsman Office, Mohammed RTO HK	Mr. Eranda - 077713687	Intercom system 4EX	SITE_VISITED	Sited visited	NOT_SENT	Cable 75m, 1/4case 21m, conduit pipe 32m, 2inch case 2.5m, RJ45 clips 4, sunbox/faceplate 4, 2 normal phones, 1 PABX, \n\n**1 CLI phone, two normal phones, exists.NO for quatation	\N	\N	\N	\N	cmuskmuvs0000erftcpa8p59b	2026-10-03 15:53:13.601	2026-10-03 15:53:13.601	\N	\N	\N	\N	\N	\N
\.


--
-- Data for Name: Task; Type: TABLE DATA; Schema: public; Owner: skybell
--

COPY public."Task" (id, "siteId", description, done, "doneAt", "createdAt") FROM stdin;
\.


--
-- Data for Name: TravelExpense; Type: TABLE DATA; Schema: public; Owner: skybell
--

COPY public."TravelExpense" (id, "siteId", "userId", date, purpose, amount, "distanceKm", "receiptFilename", "receiptOriginalName", "createdAt", "fromLocation", "toLocation", "transportMode", "tripId", type) FROM stdin;
\.


--
-- Data for Name: User; Type: TABLE DATA; Schema: public; Owner: skybell
--

COPY public."User" (id, name, email, "passwordHash", role, "mustResetPassword", "createdAt") FROM stdin;
cmuskmuvs0000erftcpa8p59b	Admin	admin@skybell.lk	$2b$10$S4UuJGIJr5eooGn7goJg.Og8J74LzSx7P8rEojx0PPn2SijLM0GNq	ADMIN	f	2026-10-03 15:53:11.896
\.


--
-- Data for Name: VoiceNote; Type: TABLE DATA; Schema: public; Owner: skybell
--

COPY public."VoiceNote" (id, "siteId", filename, "durationSeconds", label, "recordedById", "recordedAt") FROM stdin;
\.


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: skybell
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
12e13655-2650-4705-8812-da37aedfa9ef	7d5e8e89679cbf65e577537541a25c7d77de01cf98e342f063f1b05ca92c5c09	2026-10-03 15:53:11.087295+00	20260711073908_init	\N	\N	2026-10-03 15:53:11.030927+00	1
669c5375-4223-4627-858f-fa026e5c6997	f9e9f114e2b5216140af854f5baeb8a001e89b92addeed4383cae7d09edff932	2026-10-03 15:53:11.101493+00	20260711112229_add_audit_log	\N	\N	2026-10-03 15:53:11.088359+00	1
74483160-1d52-449a-a28f-0c92652d21e4	903f7f05c92e819593fc8e8f0faa17ebc278e8a9b1245fbd482f1ac7cac41a4c	2026-10-03 15:53:11.105846+00	20260712050336_add_po_invoice_customer_requirement	\N	\N	2026-10-03 15:53:11.10262+00	1
3831179f-463f-4a68-b701-40933eb0aca2	734ceb73a480ed485b4b051d3ad0a23e156550d65fe2c01338a0ad749e37902f	2026-10-04 08:59:01.808596+00	20261004085901_add_bom_section	\N	\N	2026-10-04 08:59:01.792792+00	1
dfc9fe67-023c-439b-bf7f-2488d59ba1d3	416117d2d8f58c53f68965e8222c93a882f6c5d365013e65c9a24b39d15d8932	2026-10-04 09:28:49.547744+00	20261004092849_add_sheet_fields	\N	\N	2026-10-04 09:28:49.534273+00	1
\.


--
-- Name: AuditLog AuditLog_pkey; Type: CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."AuditLog"
    ADD CONSTRAINT "AuditLog_pkey" PRIMARY KEY (id);


--
-- Name: BomItem BomItem_pkey; Type: CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."BomItem"
    ADD CONSTRAINT "BomItem_pkey" PRIMARY KEY (id);


--
-- Name: Document Document_pkey; Type: CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."Document"
    ADD CONSTRAINT "Document_pkey" PRIMARY KEY (id);


--
-- Name: Photo Photo_pkey; Type: CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."Photo"
    ADD CONSTRAINT "Photo_pkey" PRIMARY KEY (id);


--
-- Name: Site Site_pkey; Type: CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."Site"
    ADD CONSTRAINT "Site_pkey" PRIMARY KEY (id);


--
-- Name: Task Task_pkey; Type: CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."Task"
    ADD CONSTRAINT "Task_pkey" PRIMARY KEY (id);


--
-- Name: TravelExpense TravelExpense_pkey; Type: CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."TravelExpense"
    ADD CONSTRAINT "TravelExpense_pkey" PRIMARY KEY (id);


--
-- Name: User User_pkey; Type: CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_pkey" PRIMARY KEY (id);


--
-- Name: VoiceNote VoiceNote_pkey; Type: CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."VoiceNote"
    ADD CONSTRAINT "VoiceNote_pkey" PRIMARY KEY (id);


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: AuditLog_createdAt_idx; Type: INDEX; Schema: public; Owner: skybell
--

CREATE INDEX "AuditLog_createdAt_idx" ON public."AuditLog" USING btree ("createdAt");


--
-- Name: AuditLog_entityType_entityId_idx; Type: INDEX; Schema: public; Owner: skybell
--

CREATE INDEX "AuditLog_entityType_entityId_idx" ON public."AuditLog" USING btree ("entityType", "entityId");


--
-- Name: AuditLog_userId_idx; Type: INDEX; Schema: public; Owner: skybell
--

CREATE INDEX "AuditLog_userId_idx" ON public."AuditLog" USING btree ("userId");


--
-- Name: BomItem_siteId_idx; Type: INDEX; Schema: public; Owner: skybell
--

CREATE INDEX "BomItem_siteId_idx" ON public."BomItem" USING btree ("siteId");


--
-- Name: Document_siteId_idx; Type: INDEX; Schema: public; Owner: skybell
--

CREATE INDEX "Document_siteId_idx" ON public."Document" USING btree ("siteId");


--
-- Name: Photo_siteId_idx; Type: INDEX; Schema: public; Owner: skybell
--

CREATE INDEX "Photo_siteId_idx" ON public."Photo" USING btree ("siteId");


--
-- Name: Site_engineer_idx; Type: INDEX; Schema: public; Owner: skybell
--

CREATE INDEX "Site_engineer_idx" ON public."Site" USING btree (engineer);


--
-- Name: Site_jobStatus_idx; Type: INDEX; Schema: public; Owner: skybell
--

CREATE INDEX "Site_jobStatus_idx" ON public."Site" USING btree ("jobStatus");


--
-- Name: Site_microbusinessManager_idx; Type: INDEX; Schema: public; Owner: skybell
--

CREATE INDEX "Site_microbusinessManager_idx" ON public."Site" USING btree ("microbusinessManager");


--
-- Name: Task_siteId_idx; Type: INDEX; Schema: public; Owner: skybell
--

CREATE INDEX "Task_siteId_idx" ON public."Task" USING btree ("siteId");


--
-- Name: TravelExpense_siteId_idx; Type: INDEX; Schema: public; Owner: skybell
--

CREATE INDEX "TravelExpense_siteId_idx" ON public."TravelExpense" USING btree ("siteId");


--
-- Name: TravelExpense_userId_idx; Type: INDEX; Schema: public; Owner: skybell
--

CREATE INDEX "TravelExpense_userId_idx" ON public."TravelExpense" USING btree ("userId");


--
-- Name: User_email_key; Type: INDEX; Schema: public; Owner: skybell
--

CREATE UNIQUE INDEX "User_email_key" ON public."User" USING btree (email);


--
-- Name: VoiceNote_siteId_idx; Type: INDEX; Schema: public; Owner: skybell
--

CREATE INDEX "VoiceNote_siteId_idx" ON public."VoiceNote" USING btree ("siteId");


--
-- Name: AuditLog AuditLog_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."AuditLog"
    ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: BomItem BomItem_siteId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."BomItem"
    ADD CONSTRAINT "BomItem_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES public."Site"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Document Document_siteId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."Document"
    ADD CONSTRAINT "Document_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES public."Site"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Document Document_uploadedById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."Document"
    ADD CONSTRAINT "Document_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Photo Photo_siteId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."Photo"
    ADD CONSTRAINT "Photo_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES public."Site"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Photo Photo_uploadedById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."Photo"
    ADD CONSTRAINT "Photo_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Site Site_createdById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."Site"
    ADD CONSTRAINT "Site_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Task Task_siteId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."Task"
    ADD CONSTRAINT "Task_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES public."Site"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TravelExpense TravelExpense_siteId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."TravelExpense"
    ADD CONSTRAINT "TravelExpense_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES public."Site"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: TravelExpense TravelExpense_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."TravelExpense"
    ADD CONSTRAINT "TravelExpense_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: VoiceNote VoiceNote_recordedById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."VoiceNote"
    ADD CONSTRAINT "VoiceNote_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: VoiceNote VoiceNote_siteId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: skybell
--

ALTER TABLE ONLY public."VoiceNote"
    ADD CONSTRAINT "VoiceNote_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES public."Site"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict ycTskrq2BAUg5sNpmRUREeMq249RJNpZKEe6MBDmNp1OsGvHkSuyeGoEegjVB2d

